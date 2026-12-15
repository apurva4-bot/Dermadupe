import React from "react";
import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks.js";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="py-16 text-center">
      <h1 className="font-display text-3xl font-semibold">We can't find that page</h1>
      <p className="mt-2 text-stone-600">The link may be wrong, or the product may have been removed.</p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-amber-900 px-6 py-3 font-medium text-stone-50 hover:bg-stone-900"
      >
        Go to the home page
      </Link>
    </div>
  );
}
