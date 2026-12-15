import React from "react";
import { ProductGrid } from "./ProductCard.jsx";
import { Notice } from "./Status.jsx";

/** A product's dupes, then cheaper alternatives if there is no Indian dupe. */
export default function Matches({ dupes, alternatives = [] }) {
  return (
    <div className="space-y-6">
      {dupes.length > 0 && <ProductGrid products={dupes} />}
      {alternatives.length > 0 && (
        <div className="space-y-4">
          <div>
            <h3 className="font-display text-xl font-semibold">Cheaper alternatives</h3>
            <p className="text-sm text-stone-600">
              {dupes.length > 0 ? "No Indian product" : "Nothing"} is close enough in ingredients to call
              a dupe. These are the same type of product, for the same concerns, with a different formula.
            </p>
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
