import React from "react";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";

const STEPS = [
  ["You search", "Type a product, brand, ingredient or skin concern. You can combine them, like \"sunscreen for oily skin under 500\". Small spelling mistakes are fine."],
  ["We compare ingredients", "Each ingredient list is scored against the others. Distinctive ingredients count for more than common ones like glycerin."],
  ["We filter", "A dupe has to be the same type of product, for the same concern, cheaper, and at least a 30% ingredient match."],
  ["You see the closest dupes", "Indian brands come first. If only a few are close enough, we add cheaper Indian alternatives with a different formula, labelled separately."],
];

const LABELS = [
  ["Close match", "80% or more"],
  ["Good match", "50% to 79%"],
  ["Partial match", "30% to 49%"],
];

export default function HowItWorks() {
  usePageTitle("How it works");
  return (
    <>
      <PageHeader title="How it works">How Dermadupe decides what counts as a dupe.</PageHeader>
      <ol className="grid gap-5 sm:grid-cols-2">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="rounded-2xl border border-stone-200 bg-white p-6">
            <h2 className="font-display text-xl font-semibold">
              <span className="text-amber-900">{i + 1}.</span> {title}
            </h2>
            <p className="mt-2 text-sm text-stone-600">{text}</p>
          </li>
        ))}
      </ol>
      <h2 className="mb-4 mt-12 font-display text-2xl font-semibold">What the match labels mean</h2>
      <dl className="max-w-md divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white px-5">
        {LABELS.map(([label, range]) => (
          <div key={label} className="flex justify-between py-3 text-sm">
            <dt className="font-semibold">{label}</dt>
            <dd className="text-stone-600">{range}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-2xl text-sm text-stone-600">
        The score doesn't know how much of each ingredient a product contains, so two products with a
        high match can still feel or perform differently.
      </p>
      <h2 className="mb-2 mt-12 font-display text-2xl font-semibold">Prices and availability</h2>
      <p className="max-w-2xl text-sm text-stone-600">
        Most Indian prices and stock come from the brand's own store, on the date shown on the product
        page. International prices are approximate. Links to Nykaa, Amazon and other platforms open a
        search there, so check the price, seller and stock before you buy.
      </p>
    </>
  );
}
