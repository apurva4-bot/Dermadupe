import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import PRODUCT_TYPES from "../productTypes.js";

const NAV = [
  ["/", "Home"],
  ["/products", "All products"],
  ["/brands", "Brands"],
  ["/concerns", "Skin & hair concerns"],
  ["/how-it-works", "How it works"],
  ["/about", "About"],
  ["/contact", "Contact"],
];

const TYPE_NAV = PRODUCT_TYPES.map(({ slug, title }) => [`/types/${slug}`, title]);

function NavLinks({ links, onClick }) {
  return links.map(([to, label]) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/"}
      onClick={onClick}
      className={({ isActive }) =>
        `block rounded-xl px-4 py-2.5 text-base transition-colors ${
          isActive
            ? "bg-amber-900 font-semibold text-stone-50"
            : "text-stone-700 hover:bg-amber-50 hover:text-amber-900"
        }`
      }
    >
      {label}
    </NavLink>
  ));
}

/** Slides in from the left. A native dialog handles Escape and keeps keyboard focus inside. */
function SideMenu({ open, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (open) dialog.current.showModal();
    else dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      id="side-menu"
      aria-label="Menu"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="side-menu fixed inset-y-0 left-0 m-0 h-full max-h-none w-72 max-w-[85vw] border-r border-amber-900/15 bg-stone-50 p-0 text-stone-900 shadow-2xl backdrop:bg-stone-900/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-amber-900/15 px-5 py-4">
          <span className="font-display text-2xl font-bold tracking-wide">
            Derma<span className="italic text-amber-900">dupe</span>
          </span>
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="rounded-full p-2 text-stone-600 hover:bg-amber-50 hover:text-amber-900"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto p-3">
          <NavLinks links={NAV} onClick={onClose} />
          <h2 className="border-t border-amber-900/15 px-4 pb-1 pt-5 font-display text-xl font-semibold">
            Product types
          </h2>
          <NavLinks links={TYPE_NAV} onClick={onClose} />
        </nav>
      </div>
    </dialog>
  );
}

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="cheetah-print cheetah-strip w-full" />
      <header className="sticky top-0 z-30 border-b border-amber-900/15 bg-stone-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls="side-menu"
            onClick={() => setMenuOpen(true)}
            className="flex items-center gap-2 rounded-full border border-amber-900/30 px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-50"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            Menu
          </button>
          <Link to="/" className="font-display text-2xl font-bold tracking-wide">
            Derma<span className="italic text-amber-900">dupe</span>
          </Link>
          <Link
            to="/search"
            aria-label="Search"
            className="ml-auto rounded-full p-2 text-amber-900 hover:bg-amber-50"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M16 16l5 5" />
            </svg>
          </Link>
        </div>
      </header>
      <SideMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>

      <footer className="border-t border-amber-900/15 bg-white">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-8 text-sm text-stone-500 sm:px-6">
          <p>
            Matches compare simplified ingredient lists. They are not medical advice, so check the
            label and patch test before trying something new.
          </p>
          <p>
            Product names and photos belong to their respective owners. © {new Date().getFullYear()}{" "}
            Dermadupe.
          </p>
        </div>
      </footer>
    </div>
  );
}
