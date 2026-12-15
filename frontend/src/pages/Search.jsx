import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { searchDupes } from "../api.js";
import Matches from "../components/Matches.jsx";
import { formatPrice, ProductGrid } from "../components/ProductCard.jsx";
import ProductImage from "../components/ProductImage.jsx";
import SearchBar from "../components/SearchBar.jsx";
import { ErrorMessage, Loading } from "../components/Status.jsx";
import { useLoad, usePageTitle } from "../hooks.js";

/** The searched product, followed by its dupes or cheaper alternatives. */
function DupeSection({ product, dupes, alternatives }) {
  return (
    <section className="space-y-4">
      <Link
        to={`/products/${product.slug}`}
        className="group flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3"
      >
        <div className="w-20 shrink-0 overflow-hidden rounded-xl">
          <ProductImage product={product} />
        </div>
        <div>
          <p className="text-xs font-semibold text-amber-900/80">{product.brand}</p>
          <h2 className="font-display text-xl font-semibold leading-tight group-hover:text-amber-900">
            {product.name}
          </h2>
          <p className="text-sm text-stone-600">
            {formatPrice(product.price_inr)}
            {dupes.length > 0 && ` · ${dupes.length} ${dupes.length === 1 ? "dupe" : "dupes"} found`}
          </p>
        </div>
      </Link>
      <Matches dupes={dupes} alternatives={alternatives} />
    </section>
  );
}

function Results({ data }) {
  if (!data.match_type) {
    return (
      <div className="py-10 text-center text-stone-600">
        <p className="font-medium">{data.message}</p>
        <p className="mt-2 text-sm">
          Check the spelling, or browse{" "}
          <Link to="/products" className="font-medium text-amber-900 underline">
            all products
          </Link>
          .
        </p>
      </div>
    );
  }

  const isDupeSearch = data.match_type === "product" || data.match_type === "brand";
  return (
    <>
      <h1 className="mb-6 font-display text-3xl font-semibold">
        {isDupeSearch
          ? `Dupes for ${data.label}`
          : `${data.label}: ${data.results.length} ${data.results.length === 1 ? "product" : "products"}`}
      </h1>
      {data.did_you_mean && (
        <p className="-mt-4 mb-6 text-sm text-stone-600">
          We corrected the spelling of “{data.query}”.
        </p>
      )}
      {data.match_type === "product" && (
        <DupeSection
          product={data.matched_product}
          dupes={data.results}
          alternatives={data.alternatives}
        />
      )}
      {data.match_type === "brand" && (
        <div className="space-y-12">
          {data.groups.map((group) => (
            <DupeSection key={group.product.slug} {...group} />
          ))}
        </div>
      )}
      {!isDupeSearch && <ProductGrid products={data.results} />}
      {!isDupeSearch && data.message && <p className="text-stone-600">{data.message}</p>}
    </>
  );
}

export default function Search() {
  const query = (useSearchParams()[0].get("q") || "").trim();
  const { loading, data, error } = useLoad(
    () => (query ? searchDupes(query) : Promise.resolve(null)),
    query
  );
  usePageTitle(query ? `Search: ${query}` : "Search");

  return (
    <>
      <div className="mx-auto mb-10 max-w-3xl">
        <SearchBar initialQuery={query} />
      </div>
      {loading && <Loading label="Finding dupes…" />}
      {error && <ErrorMessage>{error.response?.data?.error}</ErrorMessage>}
      {data && <Results data={data} />}
      {!query && !loading && (
        <p className="py-10 text-center text-stone-600">
          Search for a product, brand, ingredient or concern.
        </p>
      )}
    </>
  );
}
