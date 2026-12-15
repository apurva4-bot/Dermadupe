"""
Write the product list and each product's cheaper options into the website, so
every page except search works without waiting for this service.

    cd python-service
    python export_catalogue.py

Run it after changing data/mock_products.json or the matching rules. The tests
fail if the exported file is out of date.
"""

import json
from pathlib import Path

from clustering import engine

OUTPUT = Path(__file__).resolve().parent.parent / "frontend" / "src" / "catalogue.json"
EXPLANATION_FIELDS = ("savings_pct", "match_pct", "match_label", "reasoning")  # what product cards show


def compact(matches):
    """Matches as slugs; the website looks up the rest of the product."""
    return [
        {"slug": m["slug"], "explanation": {k: m["explanation"][k] for k in EXPLANATION_FIELDS}}
        for m in matches
    ]


def build_catalogue():
    catalogue = []
    for product in engine.products:
        dupes, alternatives = engine.matches_for(product)
        details = {k: v for k, v in engine.public(product).items() if k != "cluster_id"}
        catalogue.append({**details, "dupes": compact(dupes), "alternatives": compact(alternatives)})
    return catalogue


def render():
    """One product per line, so changes are easy to review."""
    lines = ",\n".join(json.dumps(p, ensure_ascii=False) for p in build_catalogue())
    return f"[\n{lines}\n]\n"


if __name__ == "__main__":
    OUTPUT.write_text(render(), encoding="utf-8", newline="\n")
    print(f"Wrote {len(engine.products)} products to {OUTPUT}")
