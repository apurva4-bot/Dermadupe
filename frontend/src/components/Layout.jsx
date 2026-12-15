import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

const NAV = [
  ["/products", "Products"],
  ["/brands", "Brands"],
  ["/concerns", "Skin concerns"],
  ["/how-it-works", "How it works"],
  ["/about", "About"],
  ["/contact", "Contact"],
];

function NavLinks({ className = "" }) {
  return NAV.map(([to, label]) => (
    <NavLink
      key={to}
      to={to}
      className={({ isActive }) =>
        `${className} text-sm transition-colors hover:text-amber-900 ${isActive ? "font-semibold text-amber-900" : "text-stone-600"}`
      }
    >
      {label}
    </NavLink>
  ));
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
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-3 sm:px-6">
          <Link to="/" className="font-display text-2xl font-bold tracking-wide">
            Derma<span className="italic text-amber-900">dupe</span>
          </Link>
          <nav aria-label="Main" className="hidden gap-6 md:flex">
            <NavLinks />
          </nav>
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-full border border-amber-900/30 px-4 py-2 text-sm font-medium text-amber-900 md:hidden"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
        {menuOpen && (
          <nav id="mobile-menu" aria-label="Main" className="grid border-t border-amber-900/10 px-4 py-2 md:hidden">
            <NavLinks className="py-3" />
          </nav>
        )}
      </header>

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
