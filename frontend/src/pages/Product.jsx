import React from "react";
import { Link, useParams } from "react-router-dom";
import Matches from "../components/Matches.jsx";
import { formatPrice } from "../components/ProductCard.jsx";
import ProductImage from "../components/ProductImage.jsx";
import WhereToBuy from "../components/WhereToBuy.jsx";
import { usePageTitle } from "../hooks.js";
import { findProduct } from "../products.js";
import { typeOf } from "../productTypes.js";
import NotFound from "./NotFound.jsx";

function Detail({ label, children }) {
  return (
    <div className="border-t border-stone-200 py-3">
      <dt className="text-sm font-semibold text-stone-900">{label}</dt>
      <dd className="mt-1 text-sm text-stone-600">{children}</dd>
    </div>
  );
}

function ProductDetails({ product, dupes, alternatives }) {
  usePageTitle(`${product.brand} ${product.name}`);
  const type = typeOf(product);
  const isForHair = type.slug === "hair-care";
  return (
    <>
      <div className="grid gap-8 md:grid-cols-2">
        <ProductImage
          key={product.slug}
          product={product}
          className="self-start rounded-3xl border border-stone-200"
        />
        <div>
          <Link
            to={`/products?brand=${encodeURIComponent(product.brand)}`}
            className="font-semibold text-amber-900 hover:underline"
          >
            {product.brand}
          </Link>
          <h1 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-3 text-2xl font-semibold">
            {formatPrice(product.price_inr)}
            <span className="text-base font-normal text-stone-500">
              {product.size && ` / ${product.size}`}
              {!product.checked_on && " (approximate)"}
            </span>
          </p>
          {product.key_benefits && <p className="mt-3 text-stone-600">{product.key_benefits}</p>}
          <dl className="mt-6">
            <Detail label="Type">
              <Link to={`/types/${type.slug}`} className="text-amber-900 hover:underline">
                {type.title}
              </Link>
            </Detail>
            <Detail label="Good for">
              {product.concerns.map((concern, i) => (
                <React.Fragment key={concern}>
                  {i > 0 && ", "}
                  <Link
                    to={`/products?concern=${encodeURIComponent(concern)}`}
                    className="text-amber-900 hover:underline"
                  >
                    {concern}
                  </Link>
                </React.Fragment>
              ))}
            </Detail>
            {!isForHair && <Detail label="Skin types">{product.skin_types.join(", ")}</Detail>}
            <Detail label="Ingredients we compared">{product.ingredients}</Detail>
          </dl>
          {type.note && (
            <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-stone-700">{type.note}</p>
          )}
          <WhereToBuy product={product} />
        </div>
      </div>

      <section className="mt-14">
        <h2 className="mb-5 font-display text-2xl font-semibold sm:text-3xl">Cheaper options</h2>
        <Matches dupes={dupes} alternatives={alternatives} />
      </section>
    </>
  );
}

export default function Product() {
  const { slug } = useParams();
  const found = findProduct(slug);
  return found ? <ProductDetails {...found} /> : <NotFound />;
}
