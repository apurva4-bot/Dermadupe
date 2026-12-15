import React from "react";
import CountLinks, { countBy } from "../components/CountLinks.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";
import products from "../products.js";

export default function Concerns() {
  usePageTitle("Skin concerns");

  return (
    <>
      <PageHeader title="Skin concerns">Choose what you want help with to see products for it.</PageHeader>
      <CountLinks
        filter="concern"
        counts={countBy(products.flatMap((p) => p.concerns)).sort((a, b) => b[1] - a[1])}
      />
    </>
  );
}
