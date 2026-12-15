import React, { useState, useEffect, useRef } from "react";
import axios from "axios";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "https://dermadupe-python.onrender.com/cluster/search";

// FastAPI serves suggestions at /cluster/suggest, the Node gateway at
// /api/search/suggest. API_URL may point at either one.
const SEARCH_URL = API_URL.replace(/\/+$/, "");
const SUGGEST_URL = SEARCH_URL.endsWith("/cluster/search")
  ? SEARCH_URL.replace(/search$/, "suggest")
  : `${SEARCH_URL}/suggest`;

const FALLBACK_LABEL = {
  same_cluster_indian: "Indian alternatives in the same ingredient cluster",
  same_cluster_international: "No Indian match yet — closest international alternative shown",
  global_nearest_neighbor: "Closest overall match by ingredient similarity",
};

const QUICK_SEARCH_CHIPS = [
  { label: "Rhode Skin", type: "brand" },
  { label: "Paula's Choice", type: "brand" },
  { label: "Barrier Repair", type: "concern" },
  { label: "Snail Mucin", type: "ingredient" },
  { label: "Salicylic Acid", type: "ingredient" },
  { label: "Sunscreen SPF 50", type: "concern" },
  { label: "Hyperpigmentation", type: "concern" },
  { label: "Niacinamide", type: "ingredient" },
  { label: "Kylie Skin", type: "brand" },
  { label: "Cica", type: "ingredient" },
];

function SearchIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function ResultCard({ product }) {
  const isIndian = product.origin === "Indian";
  const [imgSrc, setImgSrc] = useState(product.image || "/images/placeholder.svg");
  const explanation = product.explanation || {};
  const price = product.price_inr ? `₹${product.price_inr.toLocaleString("en-IN")}` : `₹${(product.price_usd * 80).toLocaleString("en-IN")}`;

  return (
    <div className="group relative bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between">
      <div>
        {/* Origin & Savings Badges */}
        <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-1 pointer-events-none">
          {isIndian ? (
            <span className="bg-amber-900/90 text-stone-50 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider shadow-sm">
              Indian Pick
            </span>
          ) : (
            <span className="bg-stone-800/80 text-stone-100 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider shadow-sm">
              Global Pick
            </span>
          )}

          {explanation.savings_pct > 0 && (
            <span className="bg-emerald-700 text-white px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide shadow-sm">
              Save {explanation.savings_pct}%
            </span>
          )}
        </div>

        {/* Product Image with Fallback */}
        <div className="aspect-square w-full overflow-hidden bg-stone-100 relative">
          <img
            src={imgSrc}
            alt={product.name}
            onError={() => setImgSrc("/images/placeholder.svg")}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </div>

        {/* Product Header & Details */}
        <div className="p-4 space-y-2">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-amber-900/80 font-semibold">
              {product.brand}
            </p>
            <h3 className="font-display text-lg font-semibold leading-tight text-stone-900">
              {product.name}
            </h3>
          </div>

          <div className="flex items-center justify-between border-t border-stone-100 pt-2">
            <span className="text-stone-900 font-bold text-base">{price}</span>
            {typeof product.similarity === "number" && (
              <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                {Math.round(product.similarity * 100)}% match
              </span>
            )}
          </div>

          {/* Explanation Box */}
          {explanation.reasoning && (
            <div className="mt-3 p-3 bg-amber-50/60 border border-amber-900/10 rounded-xl text-xs text-stone-700 space-y-1.5">
              <p className="font-semibold text-amber-900 text-[11px] uppercase tracking-wider">
                Why it's a match:
              </p>
              <p className="leading-snug text-stone-600">{explanation.reasoning}</p>
              {explanation.key_benefits && (
                <p className="text-[11px] italic text-amber-900/80 pt-1 border-t border-amber-900/10">
                  "{explanation.key_benefits}"
                </p>
              )}
            </div>
          )}

          {/* Skin Concerns / Active Pills */}
          {product.concerns && product.concerns.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {product.concerns.slice(0, 3).map((concern, idx) => (
                <span
                  key={idx}
                  className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md font-medium"
                >
                  {concern}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [response, setResponse] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  // Close suggestions menu on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch Autocomplete Suggestions as user types
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await axios.get(SUGGEST_URL, { params: { q: trimmed } });
        setSuggestions(data.suggestions || []);
      } catch (e) {
        setSuggestions([]);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  const executeSearch = async (searchTerm) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;

    setQuery(searchTerm);
    setShowSuggestions(false);
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const { data } = await axios.get(API_URL, { params: { q: trimmed } });
      setResponse(data);
    } catch (err) {
      setError(
        err.response?.data?.error || "Something went wrong while searching. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    executeSearch(query);
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 font-body">
      {/* Signature cheetah-print hairline */}
      <div className="cheetah-print cheetah-strip w-full" />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-stone-50/90 backdrop-blur border-b border-amber-900/15">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <a href="#top" className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tracking-wide text-stone-900">
              Derma<span className="italic text-amber-900">dupe</span>
            </span>
          </a>
          <p className="hidden sm:block text-[11px] uppercase tracking-widest text-stone-500 font-medium">
            Luxury Looks, Honest Prices
          </p>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative">
        <div className="max-w-5xl mx-auto px-6 pt-8 sm:pt-12">
          <div className="relative rounded-3xl overflow-hidden border border-amber-900/15 shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=1400&q=80"
              alt="Woman with radiant dewy bare skin in soft clean skincare lighting"
              className="w-full h-[260px] sm:h-[340px] object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/80 via-stone-900/20 to-transparent" />
            <div className="absolute bottom-0 left-0 p-6 sm:p-10 text-stone-50">
              <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-tight max-w-xl">
                Every glow has an honest price.
              </h1>
              <p className="mt-2 text-sm sm:text-base text-stone-100/90 max-w-md">
                Search luxury skincare brands like Rhode, Paula's Choice, or CeraVe and discover ingredient-matched Indian dupes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Search Bar & Autocomplete */}
      <section className="max-w-3xl mx-auto w-full px-6 mt-8 sm:mt-10">
        <div ref={searchRef} className="relative">
          <form onSubmit={handleFormSubmit} className="flex items-center gap-3">
            <div className="flex-1 flex items-center gap-3 bg-white border-2 border-amber-900 rounded-full px-5 py-3 shadow-sm focus-within:shadow-md transition-shadow">
              <SearchIcon className="w-5 h-5 text-amber-900 shrink-0" />
              <input
                type="text"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                placeholder="Search brand (e.g. Rhode, Paula's Choice), ingredient (e.g. Salicylic Acid), or concern…"
                className="w-full bg-transparent outline-none text-stone-900 placeholder:text-stone-400 font-body text-sm sm:text-base"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="shrink-0 bg-amber-900 text-stone-50 rounded-full px-6 py-3 font-medium tracking-wide hover:bg-stone-900 transition-colors disabled:opacity-60 text-sm sm:text-base shadow-sm"
            >
              {loading ? "Searching…" : "Find Dupe"}
            </button>
          </form>

          {/* Autocomplete Suggestions Menu */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-stone-200 rounded-2xl shadow-xl z-40 overflow-hidden divide-y divide-stone-100">
              {suggestions.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => executeSearch(item.label)}
                  className="w-full text-left px-5 py-3 hover:bg-amber-50/50 flex items-center justify-between transition-colors text-sm"
                >
                  <span className="font-medium text-stone-800">{item.label}</span>
                  <span className="text-[11px] uppercase tracking-wider bg-stone-100 text-amber-900 px-2.5 py-0.5 rounded-full font-semibold">
                    {item.type}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Search Chips */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-xs uppercase tracking-wider text-amber-900/80 font-bold shrink-0">
            Quick search:
          </span>
          {QUICK_SEARCH_CHIPS.map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => executeSearch(chip.label)}
              className="shrink-0 bg-white border border-stone-200 hover:border-amber-900 hover:bg-amber-50 text-stone-700 text-xs px-3.5 py-1.5 rounded-full transition-all duration-200 font-medium shadow-2xs"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Results Section */}
      <section className="max-w-5xl mx-auto w-full px-6 mt-8 mb-20 flex-1">
        {error && (
          <p className="text-center text-amber-900 bg-amber-50 border border-amber-900/20 rounded-xl py-3 px-4 text-sm font-medium">
            {error}
          </p>
        )}

        {/* Did You Mean Correction */}
        {response && response.did_you_mean && (
          <div className="mb-6 p-4 bg-amber-100/60 border border-amber-900/20 rounded-2xl flex items-center justify-between gap-4">
            <p className="text-sm text-stone-800">
              Did you mean <span className="font-bold text-amber-900 italic">{response.did_you_mean}</span>?
            </p>
            <button
              type="button"
              onClick={() => executeSearch(response.did_you_mean)}
              className="bg-amber-900 text-stone-50 text-xs px-4 py-2 rounded-full font-semibold hover:bg-stone-900 transition-colors shadow-sm"
            >
              Search {response.did_you_mean}
            </button>
          </div>
        )}

        {/* Matched Product Banner */}
        {response && response.matched_product && (
          <div className="mb-8 p-5 bg-white border border-stone-200 rounded-2xl shadow-2xs space-y-1">
            <p className="text-sm text-stone-600">
              Matching dupes for{" "}
              <span className="text-stone-900 font-bold">
                {response.matched_product.brand} {response.matched_product.name}
              </span>{" "}
              <span className="text-stone-500">
                ({response.matched_product.price_inr ? `₹${response.matched_product.price_inr.toLocaleString("en-IN")}` : `₹${response.matched_product.price_usd * 80}`})
              </span>
            </p>
            {response.fallback_used && (
              <p className="text-xs uppercase tracking-wider font-semibold text-amber-900/80">
                {FALLBACK_LABEL[response.fallback_used] || ""}
              </p>
            )}
          </div>
        )}

        {response && response.matched_product === null && (
          <p className="text-center text-stone-500 py-10 font-medium">{response.message}</p>
        )}

        {/* Recommendations Grid */}
        {response && response.results && response.results.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {response.results.map((product, i) => (
              <ResultCard key={`${product.brand}-${product.name}-${i}`} product={product} />
            ))}
          </div>
        )}

        {!response && !loading && !error && (
          <div className="text-center py-16 text-stone-400 space-y-2">
            <p className="font-display text-2xl italic text-stone-700">Your next favorite dupe is one search away.</p>
            <p className="text-xs text-stone-500">Search by brand (e.g. Rhode Skin, Paula's Choice), ingredient (e.g. Salicylic Acid), or concern (e.g. Barrier Repair).</p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-amber-900/15 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-10 text-center space-y-2">
          <p className="font-display text-lg text-stone-900 font-semibold">Customer Care &amp; Support</p>
          <p className="text-sm text-stone-500">
            Questions about a match, a brand, or the data behind Dermadupe? We're here.
          </p>
          <a
            href="mailto:tongeapurva4@gmail.com"
            className="inline-block text-amber-900 font-medium hover:text-stone-900 transition-colors"
          >
            tongeapurva4@gmail.com
          </a>
          <p className="text-[11px] text-stone-400 pt-4">
            © {new Date().getFullYear()} Dermadupe. All product names are trademarks of their
            respective owners.
          </p>
        </div>
      </footer>
    </div>
  );
}
