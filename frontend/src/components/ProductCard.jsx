import React from "react";
import { Link } from "react-router-dom";
import { platformLinks } from "../whereToBuy.js";
import ProductImage from "./ProductImage.jsx";

export const formatPrice = (amount) => `₹${amount.toLocaleString("en-IN")}`;

export default function ProductCard({ product, isAlternative = false }) {
  const { explanation } = product; // only present when shown as a dupe or alternative

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-lg">
      <div className="relative">
        <ProductImage product={product} />
        {product.origin === "Indian" && (
          <span className="absolute left-3 top-3 rounded-full bg-amber-900/90 px-2.5 py-1 text-[11px] font-semibold text-stone-50">
            Indian pick
          </span>
        )}
        {explanation && (
          <span className="absolute right-3 top-3 rounded-full bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white">
            Save {explanation.savings_pct}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 border-t border-stone-100 p-4">
        <div>
          <p className="text-xs font-semibold text-amber-900/80">{product.brand}</p>
          <h3 className="font-display text-lg font-semibold leading-tight text-stone-900 group-hover:text-amber-900">
            {/* The link covers the whole card; the platform links below sit above it. */}
            <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0">
              {product.name}
            </Link>
          </h3>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <span>
            <span className="font-semibold">{formatPrice(product.price_inr)}</span>
            {product.size && <span className="text-xs text-stone-500"> / {product.size}</span>}
          </span>
          {explanation && !isAlternative ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              {explanation.match_label} · {explanation.match_pct}%
            </span>
          ) : (
            <span className="text-xs text-stone-500">{product.category}</span>
          )}
        </div>
        {product.in_stock === false && (
          <p className="text-xs font-semibold text-red-700">Out of stock on the brand's store</p>
        )}
        {explanation && (
          <>
            <p className="text-xs leading-snug text-stone-600">{explanation.reasoning}</p>
            <p className="relative z-10 flex flex-wrap items-center gap-x-3 border-t border-stone-100 pt-2 text-xs text-stone-500">
              Search on
              {platformLinks(product).map(({ platform, url }) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="py-1 font-medium text-amber-900 hover:underline"
                >
                  {platform}
                </a>
              ))}
            </p>
          </>
        )}
      </div>
    </article>
  );
}

export function ProductGrid({ products, areAlternatives = false }) {
  return (
    <div className="grid grid-cols-1 gap-5 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.slug} product={product} isAlternative={areAlternatives} />
      ))}
    </div>
  );
}
