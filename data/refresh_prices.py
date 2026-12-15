"""
Update prices and stock in mock_products.json from each Indian brand's own store.

    python data/refresh_prices.py

Most of these brands use Shopify, which publishes price and stock at
<product page>.js. Products that can't be read are listed and left unchanged.
International products keep their approximate prices.
"""

import json
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

DATA_PATH = Path(__file__).resolve().parent / "mock_products.json"


def fetch_variants(product_url):
    request = urllib.request.Request(f"{product_url}.js", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.load(response)["variants"]


def compact(text):
    return re.sub(r"\s", "", text or "").lower()


def choose_variant(variants, size):
    """The saved size if the store lists it, otherwise the default option.

    Makeup is listed by shade: if the first shade is sold out, use one in stock at the same price.
    """
    default = next((v for v in variants if size and compact(v["title"]).startswith(compact(size))), None)
    if default:
        return default
    in_stock = (v for v in variants if v["available"] and v["price"] == variants[0]["price"])
    return next(in_stock, variants[0])


def dump(products):
    """JSON with short lists kept on one line, so changes are easy to review."""
    text = json.dumps(products, ensure_ascii=False, indent=2)
    return re.sub(r"\[\s+(\"[^\[\]{}]*?\")\s+\]", lambda m: "[" + re.sub(r"\s*\n\s*", " ", m[1]) + "]", text) + "\n"


def main():
    products = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    updated, failed = 0, []
    for product in products:
        url = product.get("product_url", "")
        if product["origin"] != "Indian" or "/products/" not in url:
            continue
        name = f"{product['brand']} {product['name']}"
        try:
            variant = choose_variant(fetch_variants(url), product.get("size"))
            price = round(variant["price"] / 100)
            if price <= 0:
                raise ValueError(f"unexpected price {price}")
        except Exception as error:  # one broken page must not stop the rest
            failed.append(f"{name}: {error}")
            continue
        if price != product["price_inr"]:
            print(f"{name}: ₹{product['price_inr']} -> ₹{price}")
        product.update(price_inr=price, in_stock=variant["available"], checked_on=date.today().isoformat())
        updated += 1
        time.sleep(0.3)

    DATA_PATH.write_text(dump(products), encoding="utf-8", newline="\n")
    print(f"\nUpdated {updated} products.")
    if failed:
        print("Left unchanged:", *failed, sep="\n  ")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
