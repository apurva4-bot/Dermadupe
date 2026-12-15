import React, { useEffect, useState } from "react";

export function Loading({ label = "Loading…" }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="py-16 text-center text-stone-500">
      <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-amber-900/20 border-t-amber-900" />
      <p>{label}</p>
      {slow && <p className="mt-1 text-sm">Our server is waking up. This can take up to a minute.</p>}
    </div>
  );
}

export function ErrorMessage({ children }) {
  return (
    <p role="alert" className="rounded-xl border border-amber-900/20 bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-900">
      {children || "Something went wrong. Please try again in a moment."}
    </p>
  );
}

export function Notice({ children }) {
  return (
    <p className="rounded-xl border border-stone-200 bg-white px-5 py-4 text-sm text-stone-600">
      {children}
    </p>
  );
}
