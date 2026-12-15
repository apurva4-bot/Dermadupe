import React from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ProductGrid } from "../components/ProductCard.jsx";
import { usePageTitle } from "../hooks.js";
import products from "../products.js";
import PRODUCT_TYPES from "../productTypes.js";
import NotFound from "./NotFound.jsx";

const MAX_CONCERNS = 8;

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm transition-colors ${
        active
          ? "border-amber-900 bg-amber-900 font-medium text-stone-50"
          : "border-stone-300 bg-white text-stone-700 hover:border-amber-900 hover:bg-amber-50"
      }`}
    >
      {children}
    </button>
  );
}

function Banner({ type, count }) {
  return (
    <header
      style={{ backgroundColor: type.background || "#f3e9dd" }}
      className="mb-8 overflow-hidden rounded-3xl border border-amber-900/10 sm:grid sm:min-h-[300px] sm:grid-cols-2"
    >
      {type.image && (
        <img
          src={type.image}
          alt=""
          style={{ objectPosition: type.position, objectFit: type.fit }}
          className="h-56 w-full object-cover sm:order-last sm:h-[360px]"
        />
      )}
      <div className="flex flex-col justify-center p-6 sm:p-10">
        <h1 className="font-display text-4xl font-semibold leading-tight text-stone-900 sm:text-5xl">
          {type.title}
        </h1>
        <p className="mt-3 max-w-md text-stone-700">{type.text}</p>
        <p className="mt-4 text-sm font-medium text-amber-900">{count} products</p>
        {type.credit && <p className="mt-2 text-xs text-stone-700">Illustration by {type.credit}</p>}
      </div>
    </header>
  );
}

function TypePage({ type }) {
  usePageTitle(type.title);
  const [params, setParams] = useSearchParams();
  const ofType = products.filter((p) => type.categories.includes(p.category));

  const counts = new Map();
  ofType.flatMap((p) => p.concerns).forEach((c) => counts.set(c, (counts.get(c) || 0) + 1));
  const concerns = [...counts].sort((a, b) => b[1] - a[1]).slice(0, MAX_CONCERNS).map(([c]) => c);

  const category = params.get("type");
  const concern = params.get("concern");
  const toggle = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || next.get(key) === value) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const shown = ofType
    .filter((p) => (!category || p.category === category) && (!concern || p.concerns.includes(concern)))
    .sort((a, b) => a.price_inr - b.price_inr);

  return (
    <>
      <Banner type={type} count={ofType.length} />
      <div className="mb-6 space-y-3">
        {type.categories.length > 1 && (
          <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
            <Chip active={!category} onClick={() => toggle("type", null)}>
              All
            </Chip>
            {type.categories.map((c) => (
              <Chip key={c} active={category === c} onClick={() => toggle("type", c)}>
                {c === "Hair Care" ? "Treatments" : c}
              </Chip>
            ))}
          </div>
        )}
        <div role="group" aria-label="Good for" className="flex flex-wrap gap-2">
          {concerns.map((c) => (
            <Chip key={c} active={concern === c} onClick={() => toggle("concern", c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>
      {type.note && (
        <p className="mb-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-stone-700">{type.note}</p>
      )}
      <p aria-live="polite" className="mb-4 text-sm text-stone-600">
        {shown.length} {shown.length === 1 ? "product" : "products"}, cheapest first. Open one to see
        its dupes.
      </p>
      {shown.length > 0 ? (
        <ProductGrid products={shown} />
      ) : (
        <p className="py-12 text-center text-stone-600">
          Nothing fits both filters.{" "}
          <Link to={`/types/${type.slug}`} className="font-medium text-amber-900 underline">
            Show all
          </Link>
        </p>
      )}
    </>
  );
}

export default function ProductType() {
  const { slug } = useParams();
  const type = PRODUCT_TYPES.find((t) => t.slug === slug);
  return type ? <TypePage key={slug} type={type} /> : <NotFound />;
}
