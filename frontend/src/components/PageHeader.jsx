import React from "react";

export default function PageHeader({ title, children }) {
  return (
    <header className="mb-8">
      <h1 className="font-display text-3xl font-semibold text-stone-900 sm:text-4xl">{title}</h1>
      {children && <p className="mt-2 max-w-2xl text-stone-600">{children}</p>}
    </header>
  );
}
