import React from "react";
import { Link } from "react-router-dom";
import SearchBar from "../components/SearchBar.jsx";
import { usePageTitle } from "../hooks.js";

const QUICK_SEARCHES = [
  "Rhode Skin", "CeraVe", "Laneige", "Snail Mucin", "Salicylic Acid", "Barrier Repair", "Sunscreen under 500",
];

const SECTIONS = [
  ["/products", "All products", "Browse the full catalogue by type, brand and origin."],
  ["/brands", "Brands", "See every brand we cover, Indian and international."],
  ["/concerns", "Skin concerns", "Start from what your skin needs, like acne or dryness."],
];

export default function Home() {
  usePageTitle();
  return (
    <>
      <section className="relative overflow-hidden rounded-3xl border border-amber-900/15">
        <img
          src="/images/hero-1800.webp"
          srcSet="/images/hero-900.webp 900w, /images/hero-1800.webp 1800w"
          sizes="(min-width: 1280px) 1216px, (min-width: 768px) 100vw, 720px"
          alt="Indian models with a range of skin tones standing side by side in rose and bronze outfits"
          className="h-[380px] w-full object-cover object-top sm:h-[480px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/85 via-stone-900/30 to-transparent" />
        <div className="absolute bottom-0 left-0 p-6 text-stone-50 sm:p-10">
          <h1 className="max-w-xl font-display text-3xl font-semibold leading-tight sm:text-5xl">
            Every glow has an honest price.
          </h1>
          <p className="mt-2 max-w-md text-sm sm:text-base">
            Search a luxury skincare product and find a cheaper one with similar ingredients, Indian
            brands first.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-8 max-w-3xl">
        <SearchBar large />
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {QUICK_SEARCHES.map((term) => (
            <Link
              key={term}
              to={`/search?q=${encodeURIComponent(term)}`}
              className="rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-sm text-stone-700 hover:border-amber-900 hover:bg-amber-50"
            >
              {term}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-5 sm:grid-cols-3">
        {SECTIONS.map(([to, title, text]) => (
          <Link
            key={to}
            to={to}
            className="rounded-2xl border border-stone-200 bg-white p-6 transition-shadow hover:shadow-lg"
          >
            <h2 className="font-display text-2xl font-semibold text-amber-900">{title}</h2>
            <p className="mt-1 text-sm text-stone-600">{text}</p>
          </Link>
        ))}
      </section>
    </>
  );
}
