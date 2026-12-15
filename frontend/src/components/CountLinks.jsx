import React from "react";
import { Link } from "react-router-dom";

/** Link tiles with product counts, used by the Brands and Skin concerns pages. */
export default function CountLinks({ counts, filter }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {counts.map(([label, count]) => (
        <Link
          key={label}
          to={`/products?${filter}=${encodeURIComponent(label)}`}
          className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 hover:border-amber-900 hover:bg-amber-50"
        >
          <span className="font-medium">{label}</span>
          <span className="shrink-0 text-sm text-stone-500">
            {count} {count === 1 ? "product" : "products"}
          </span>
        </Link>
      ))}
    </div>
  );
}

export function countBy(values) {
  const counts = new Map();
  values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
  return [...counts];
}
