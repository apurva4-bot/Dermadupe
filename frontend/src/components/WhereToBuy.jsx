import React from "react";
import { formatDate, hostname, platformLinks } from "../whereToBuy.js";
import { formatPrice } from "./ProductCard.jsx";

const LINK = "rounded-full border px-4 py-2 text-sm font-medium transition-colors";

export default function WhereToBuy({ product }) {
  const checked = product.in_stock !== undefined;
  return (
    <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
      <h2 className="font-display text-xl font-semibold">Where to buy</h2>
      {product.product_url && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-semibold">{checked ? `${product.brand} store` : "Official site"}</p>
            {checked && (
              <p className="text-stone-600">
                <span className={`font-semibold ${product.in_stock ? "text-emerald-700" : "text-red-700"}`}>
                  {product.in_stock ? "In stock" : "Out of stock"}
                </span>{" "}
                at {formatPrice(product.price_inr)} on {formatDate(product.checked_on)}
              </p>
            )}
          </div>
          <a
            href={product.product_url}
            target="_blank"
            rel="noreferrer"
            className={`${LINK} border-amber-900 bg-amber-900 text-stone-50 hover:bg-amber-950`}
          >
            View on {hostname(product.product_url)}
          </a>
        </div>
      )}
      <p className="mt-4 text-sm font-semibold">Search other platforms</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {platformLinks(product).map(({ platform, url }) => (
          <li key={platform}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={`${LINK} block border-stone-300 text-stone-700 hover:border-amber-900 hover:bg-amber-50`}
            >
              {platform}
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-stone-500">
        These open a search on each platform. Check the price and stock there before you buy.
      </p>
    </section>
  );
}
