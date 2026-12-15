import React from "react";
import { useSearchParams } from "react-router-dom";
import { getProducts } from "../api.js";
import PageHeader from "../components/PageHeader.jsx";
import { ProductGrid } from "../components/ProductCard.jsx";
import { ErrorMessage, Loading } from "../components/Status.jsx";
import { useLoad, usePageTitle } from "../hooks.js";

const FILTERS = [
  ["category", "Type", (p) => [p.category]],
  ["brand", "Brand", (p) => [p.brand]],
  ["origin", "Origin", (p) => [p.origin]],
  ["concern", "Concern", (p) => p.concerns],
];

export default function Products() {
  usePageTitle("Products");
  const [params, setParams] = useSearchParams();
  const { loading, data: products, error } = useLoad(getProducts, "products");

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const shown = (products || []).filter((p) =>
    FILTERS.every(([key, , values]) => !params.get(key) || values(p).includes(params.get(key)))
  );
  const filtered = FILTERS.some(([key]) => params.get(key));

  return (
    <>
      <PageHeader title="Products">Open any product to see its details and cheaper dupes.</PageHeader>
      {loading && <Loading label="Loading products…" />}
      {error && <ErrorMessage />}
      {products && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {FILTERS.map(([key, label, values]) => (
              <label key={key} className="text-sm font-medium text-stone-700">
                {label}
                <select
                  value={params.get(key) || ""}
                  onChange={(e) => setFilter(key, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-normal"
                >
                  <option value="">All</option>
                  {[...new Set(products.flatMap(values))].sort().map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="mb-4 flex items-center justify-between text-sm text-stone-600">
            <p aria-live="polite">
              {shown.length} {shown.length === 1 ? "product" : "products"}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={() => setParams({}, { replace: true })}
                className="font-medium text-amber-900 underline"
              >
                Clear filters
              </button>
            )}
          </div>
          {shown.length > 0 ? (
            <ProductGrid products={shown} />
          ) : (
            <p className="py-12 text-center text-stone-600">No products fit all of these filters.</p>
          )}
        </>
      )}
    </>
  );
}
