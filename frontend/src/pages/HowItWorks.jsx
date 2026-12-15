import React from "react";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";

const STEPS = [
  ["You search", "Type a product, brand, ingredient or skin concern. Small spelling mistakes are fine."],
  ["We compare ingredients", "Each ingredient list is scored against the others. Distinctive ingredients count for more than common ones like glycerin."],
  ["We filter", "A dupe has to be the same type of product, cheaper, and at least a 30% ingredient match."],
  ["You see the closest dupes", "Indian brands come first. If no Indian product is close enough, we show international ones."],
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
    </>
  );
}
