import React from "react";
import { Link, useParams } from "react-router-dom";
import { getProduct } from "../api.js";
import { formatPrice, ProductGrid } from "../components/ProductCard.jsx";
import ProductImage from "../components/ProductImage.jsx";
import { ErrorMessage, Loading, Notice } from "../components/Status.jsx";
import { useLoad, usePageTitle } from "../hooks.js";
import NotFound from "./NotFound.jsx";

const hostname = (url) => new URL(url).hostname.replace(/^www\./, "");

function Detail({ label, children }) {
  return (
    <div className="border-t border-stone-200 py-3">
      <dt className="text-sm font-semibold text-stone-900">{label}</dt>
      <dd className="mt-1 text-sm text-stone-600">{children}</dd>
    </div>
  );
}

function ProductDetails({ product, dupes, message }) {
  usePageTitle(`${product.brand} ${product.name}`);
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
          <p className="mt-3 text-2xl font-semibold">{formatPrice(product.price_inr)}</p>
          {product.key_benefits && <p className="mt-3 text-stone-600">{product.key_benefits}</p>}
          <dl className="mt-6">
            <Detail label="Type">{product.category}</Detail>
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
            <Detail label="Skin types">{product.skin_types.join(", ")}</Detail>
            <Detail label="Ingredients we compared">{product.ingredients}</Detail>
          </dl>
          {product.product_url && (
            <a
              href={product.product_url}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block rounded-full border-2 border-amber-900 px-5 py-2 text-sm font-medium text-amber-900 hover:bg-amber-900 hover:text-stone-50"
            >
              View on {hostname(product.product_url)}
            </a>
          )}
        </div>
      </div>

      <section className="mt-14">
        <h2 className="mb-5 font-display text-2xl font-semibold sm:text-3xl">Cheaper dupes</h2>
        {dupes.length > 0 ? <ProductGrid products={dupes} /> : <Notice>{message}</Notice>}
      </section>
    </>
  );
}

export default function Product() {
  const { slug } = useParams();
  const { loading, data, error } = useLoad(() => getProduct(slug), slug);

  if (loading) return <Loading label="Loading product…" />;
  if (error?.response?.status === 404) return <NotFound />;
  if (error) return <ErrorMessage />;
  return <ProductDetails {...data} />;
}
