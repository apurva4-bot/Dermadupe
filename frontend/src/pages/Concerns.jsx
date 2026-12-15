import React from "react";
import CountLinks, { countBy } from "../components/CountLinks.jsx";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";
import products from "../products.js";
import { typeOf } from "../productTypes.js";

const SECTIONS = [
  ["skin", "Skin"],
  ["hair-care", "Hair"],
  ["lips", "Lips"],
  ["foundation", "Foundation coverage and finish"],
];

/** A concern found in only one of the types above belongs to it; anything shared is about skin. */
function sectionOf(concern) {
  const types = new Set(products.filter((p) => p.concerns.includes(concern)).map((p) => typeOf(p).slug));
  const [only] = types;
  return types.size === 1 && SECTIONS.some(([slug]) => slug === only) ? only : "skin";
}

const COUNTS = countBy(products.flatMap((p) => p.concerns)).sort((a, b) => b[1] - a[1]);

export default function Concerns() {
  usePageTitle("Skin & hair concerns");

  return (
    <>
      <PageHeader title="Skin & hair concerns">
        Choose what you want help with to see products for it.
      </PageHeader>
      {SECTIONS.map(([slug, title]) => (
        <section key={slug} className="mb-10">
          <h2 className="mb-4 font-display text-2xl font-semibold">{title}</h2>
          <CountLinks filter="concern" counts={COUNTS.filter(([c]) => sectionOf(c) === slug)} />
        </section>
      ))}
    </>
  );
}
