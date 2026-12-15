import React from "react";
import CountLinks, { countBy } from "../components/CountLinks.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";
import products from "../products.js";

export default function Brands() {
  usePageTitle("Brands");

  return (
    <>
      <PageHeader title="Brands">Pick a brand to see the products we have from it.</PageHeader>
      {["Indian", "International"].map((origin) => (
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
