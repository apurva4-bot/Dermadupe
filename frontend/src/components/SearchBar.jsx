import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSuggestions } from "../api.js";

export default function SearchBar({ initialQuery = "", large = false }) {
  const [query, setQuery] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => setQuery(initialQuery), [initialQuery]);

  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    let current = true;
    const timer = setTimeout(() => {
      getSuggestions(trimmed)
        .then((items) => current && setSuggestions(items))
        .catch(() => current && setSuggestions([]));
    }, 200);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query]);

  const search = (term) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div ref={ref} className="relative w-full" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
        className="flex items-center gap-2 sm:gap-3"
      >
        <input
          type="search"
          aria-label="Search by product, brand, ingredient or skin concern"
          autoComplete="off"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Brand, product or concern"
          className={`min-w-0 flex-1 rounded-full border-2 border-amber-900 bg-white px-5 placeholder:text-stone-500 ${large ? "py-3" : "py-2"}`}
        />
        <button
          type="submit"
          className={`shrink-0 rounded-full bg-amber-900 px-5 font-medium text-stone-50 transition-colors hover:bg-stone-900 ${large ? "py-3 sm:px-6" : "py-2"}`}
        >
          Find dupe
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-2 divide-y divide-stone-100 overflow-hidden rounded-2xl border border-stone-200 bg-white text-left shadow-xl">
          {suggestions.map((item) => (
            <li key={`${item.type}-${item.label}`}>
              <button
                type="button"
                onClick={() => search(item.label)}
                className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left text-sm hover:bg-amber-50"
              >
                <span className="font-medium text-stone-800">{item.label}</span>
                <span className="shrink-0 text-xs text-stone-500">{item.type}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
