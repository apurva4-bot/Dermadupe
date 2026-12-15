import React from "react";
import { getProducts } from "../api.js";
import CountLinks, { countBy } from "../components/CountLinks.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { ErrorMessage, Loading } from "../components/Status.jsx";
import { useLoad, usePageTitle } from "../hooks.js";

export default function Brands() {
  usePageTitle("Brands");
  const { loading, data: products, error } = useLoad(getProducts, "products");

  return (
    <>
      <PageHeader title="Brands">Pick a brand to see the products we have from it.</PageHeader>
      {loading && <Loading label="Loading brands…" />}
      {error && <ErrorMessage />}
      {products &&
        ["Indian", "International"].map((origin) => (
          <section key={origin} className="mb-10">
            <h2 className="mb-4 font-display text-2xl font-semibold">{origin} brands</h2>
            <CountLinks
              filter="brand"
              counts={countBy(products.filter((p) => p.origin === origin).map((p) => p.brand)).sort(
                (a, b) => a[0].localeCompare(b[0])
              )}
            />
          </section>
        ))}
    </>
  );
}
