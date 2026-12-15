import React from "react";
import { ProductGrid } from "./ProductCard.jsx";
import { Notice } from "./Status.jsx";

function alternativesNote(dupes) {
  if (dupes.some((dupe) => dupe.origin === "Indian")) {
    return "Also cheaper, the same type of product and for the same concerns, but with a different formula.";
  }
  const none = dupes.length > 0 ? "No Indian product" : "Nothing";
  return `${none} is close enough in ingredients to call a dupe. These are the same type of product, for the same concerns, with a different formula.`;
}

/** A product's dupes, then cheaper alternatives with a different formula. */
export default function Matches({ dupes, alternatives = [] }) {
  return (
    <div className="space-y-6">
      {dupes.length > 0 && <ProductGrid products={dupes} />}
      {alternatives.length > 0 && (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-xl font-semibold">Cheaper alternatives</h3>
            <p className="text-sm text-stone-600">{alternativesNote(dupes)}</p>
          </div>
          <ProductGrid products={alternatives} areAlternatives />
        </div>
      )}
      {dupes.length === 0 && alternatives.length === 0 && (
        <Notice>We don't have a cheaper product like this one in our list yet.</Notice>
      )}
    </div>
  );
}
