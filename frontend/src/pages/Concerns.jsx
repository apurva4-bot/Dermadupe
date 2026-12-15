import React from "react";
import { getProducts } from "../api.js";
import CountLinks, { countBy } from "../components/CountLinks.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { ErrorMessage, Loading } from "../components/Status.jsx";
import { useLoad, usePageTitle } from "../hooks.js";

export default function Concerns() {
  usePageTitle("Skin concerns");
  const { loading, data: products, error } = useLoad(getProducts, "products");

  return (
    <>
      <PageHeader title="Skin concerns">Choose what you want help with to see products for it.</PageHeader>
      {loading && <Loading label="Loading skin concerns…" />}
      {error && <ErrorMessage />}
      {products && (
        <CountLinks
          filter="concern"
          counts={countBy(products.flatMap((p) => p.concerns)).sort((a, b) => b[1] - a[1])}
        />
      )}
    </>
  );
}
