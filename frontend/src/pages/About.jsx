import React from "react";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader.jsx";
import { usePageTitle } from "../hooks.js";

export default function About() {
  usePageTitle("About");
  return (
    <>
      <PageHeader title="About Dermadupe" />
      <div className="max-w-2xl space-y-4 text-stone-700">
        <p>
          Dermadupe helps you find affordable alternatives to luxury skincare by comparing
          ingredients, with Indian brands shown first.
        </p>
        <p>
          Read{" "}
          <Link to="/how-it-works" className="font-medium text-amber-900 underline">
            how matching works
          </Link>{" "}
          or{" "}
          <Link to="/products" className="font-medium text-amber-900 underline">
            browse all products
          </Link>
          .
        </p>
      </div>
    </>
  );
}
