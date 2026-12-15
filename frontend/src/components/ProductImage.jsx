import React, { useState } from "react";

export default function ProductImage({ product, className = "" }) {
  const [failed, setFailed] = useState(false);
  const hasPhoto = product.image && !failed;

  return (
    <div className={`relative aspect-square overflow-hidden bg-white ${className}`}>
      <img
        src={hasPhoto ? product.image : "/images/placeholder.svg"}
        alt={hasPhoto ? `${product.brand} ${product.name}` : ""}
        onError={() => setFailed(true)}
        loading="lazy"
        className="h-full w-full object-contain"
      />
      {!hasPhoto && (
        <span className="absolute inset-x-0 bottom-0 bg-stone-50/90 py-1 text-center text-[11px] text-stone-500">
          Photo not available
        </span>
      )}
    </div>
  );
}
