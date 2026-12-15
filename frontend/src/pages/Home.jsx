import React from "react";
import { Link } from "react-router-dom";
import { formatPrice } from "../components/ProductCard.jsx";
import ProductImage from "../components/ProductImage.jsx";
import SearchBar from "../components/SearchBar.jsx";
import { usePageTitle } from "../hooks.js";
import products, { findProduct } from "../products.js";
import PRODUCT_TYPES from "../productTypes.js";

const QUICK_SEARCHES = ["Rhode Skin", "CeraVe", "Snail Mucin", "Skin tint", "Sunscreen under 500"];
const FEATURED_DUPES = 3;

/** The closest dupe of each international product, best ingredient match first, one per type. */
function closestDupes() {
  const types = new Set();
  return products
    .filter((p) => p.origin === "International" && p.dupes.length > 0)
    .map((p) => ({ product: p, dupe: findProduct(p.slug).dupes[0] }))
    .sort((a, b) => b.dupe.explanation.match_pct - a.dupe.explanation.match_pct)
    .filter(({ product }) => !types.has(product.category) && types.add(product.category))
    .slice(0, FEATURED_DUPES);
}

const FEATURED = closestDupes();

function SectionHeading({ title, children }) {
  return (
    <div className="mb-6">
      <h2 className="font-display text-3xl font-semibold sm:text-4xl">{title}</h2>
      <p className="mt-1 text-stone-600">{children}</p>
    </div>
  );
}

function Hero() {
  return (
    // No overflow-hidden here: the search suggestions open below the banner.
    <section className="relative rounded-3xl bg-[#d9bda0] md:min-h-[520px]">
      <img
        src="/images/home-hero.webp"
        alt="Illustration of three women with different skin tones"
        className="h-64 w-full rounded-t-3xl object-cover object-bottom md:fade-left md:absolute md:inset-y-0 md:right-0 md:h-full md:w-1/2 md:rounded-l-none md:rounded-r-3xl"
      />
      <div className="relative flex flex-col justify-center p-6 sm:p-10 md:min-h-[520px] md:w-1/2 lg:pl-14">
        <h1 className="font-display text-4xl font-semibold leading-[1.05] text-stone-900 sm:text-6xl">
          Every glow has an honest price.
        </h1>
        <p className="mb-6 mt-4 max-w-md text-stone-800">
          Search a luxury skincare, makeup or hair product and find a cheaper one with similar
          ingredients, Indian brands first.
        </p>
        <SearchBar large />
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_SEARCHES.map((term) => (
            <Link
              key={term}
              to={`/search?q=${encodeURIComponent(term)}`}
              className="rounded-full bg-white/70 px-3.5 py-1.5 text-sm text-stone-800 hover:bg-white"
            >
              {term}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function TypeTile({ type, className }) {
  return (
    <Link
      to={`/types/${type.slug}`}
      className={`group overflow-hidden rounded-2xl border border-stone-200 bg-white transition-shadow hover:shadow-lg ${className}`}
    >
      <div className="h-40 overflow-hidden sm:h-60" style={{ backgroundColor: type.background }}>
        <img
          src={type.image}
          alt=""
          loading="lazy"
          style={{ objectPosition: type.position, objectFit: type.fit }}
          className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
        />
      </div>
      <h3 className="px-4 py-3 font-display text-lg font-semibold leading-tight group-hover:text-amber-900 sm:text-xl">
        {type.title}
      </h3>
    </Link>
  );
}

function DupePair({ product, dupe }) {
  const { savings_pct: saving, match_pct: match } = dupe.explanation;
  return (
    <Link
      to={`/products/${product.slug}`}
      className="group rounded-2xl border border-stone-200 bg-white p-4 transition-shadow hover:shadow-lg"
    >
      <div className="grid grid-cols-2 gap-3">
        {[product, dupe].map((p, i) => (
          <div key={p.slug}>
            <ProductImage product={p} className="rounded-xl" />
            <p className="mt-2 text-xs font-semibold text-amber-900/80">{p.brand}</p>
            <p className="line-clamp-2 text-sm leading-snug">{p.name}</p>
            <p className={`mt-1 font-semibold ${i === 0 ? "text-stone-500" : "text-emerald-800"}`}>
              {formatPrice(p.price_inr)}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 border-t border-stone-100 pt-3 text-sm text-stone-700">
        <span className="font-semibold text-emerald-800">Save {saving}%</span> with a {match}%
        ingredient match
      </p>
    </Link>
  );
}

export default function Home() {
  usePageTitle();
  const pictured = PRODUCT_TYPES.filter((type) => type.image);
  return (
    <div className="space-y-16 sm:space-y-20">
      <Hero />

      <section>
        <SectionHeading title="What are you looking for?">Pick a type to see every product.</SectionHeading>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
          {pictured.map((type, i) => (
            // The first tile is wide on phones so nine tiles fill two columns evenly.
            <TypeTile key={type.slug} type={type} className={i === 0 ? "col-span-2 sm:col-span-1" : ""} />
          ))}
        </div>
        <p className="mt-5 text-sm text-stone-600">
          Also see{" "}
          {PRODUCT_TYPES.filter((type) => !type.image).map((type) => (
            <Link
              key={type.slug}
              to={`/types/${type.slug}`}
              className="font-medium text-amber-900 underline"
            >
              {type.title.toLowerCase()}
            </Link>
          ))}
          ,{" "}
          <Link to="/brands" className="font-medium text-amber-900 underline">
            all brands
          </Link>{" "}
          or{" "}
          <Link to="/concerns" className="font-medium text-amber-900 underline">
            skin and hair concerns
          </Link>
          .
        </p>
      </section>

      <section>
        <SectionHeading title="Closest dupes">Big names, next to a cheaper match.</SectionHeading>
        <div className="grid gap-5 md:grid-cols-3">
          {FEATURED.map((pair) => (
            <DupePair key={pair.product.slug} {...pair} />
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl bg-[#f3d5be] md:grid md:grid-cols-2">
        <img
          src="/images/home-skin-tones.webp"
          alt="Illustration of seven women sitting side by side, from deep to light skin tones"
          loading="lazy"
          className="h-72 w-full object-cover object-bottom md:h-[440px]"
        />
        <div className="flex flex-col items-start justify-center p-6 sm:p-10">
          <h2 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
            Your skin, as it is.
          </h2>
          <p className="mt-3 max-w-md text-stone-800">
            Find foundations and skin tints by coverage and finish, then pick your shade from the
            brand's own chart.
          </p>
          <Link
            to="/types/foundation"
            className="mt-6 rounded-full bg-amber-900 px-6 py-3 font-medium text-stone-50 hover:bg-stone-900"
          >
            See foundations
          </Link>
        </div>
      </section>
    </div>
  );
}
