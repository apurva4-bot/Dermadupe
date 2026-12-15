// The product-type pages at /types/<slug>, in the order the home page and menu show them.
// `background` matches the edge of the picture, `position` is the part to keep when cropped,
// and `fit: "contain"` shows the whole picture instead.
// `onHomeGrid: false` leaves a type out of the home grid: foundation has its own section there.
const PRODUCT_TYPES = [
  {
    slug: "toners-exfoliators",
    title: "Toners & exfoliators",
    text: "Toners, leave-on acids and rinse-off peels.",
    categories: ["Toners", "Exfoliants", "Peels"],
    image: "/images/toners.svg",
    background: "#f3ddd0",
    position: "50% 45%",
  },
  {
    slug: "foundation",
    title: "Foundation & skin tints",
    text: "Skin-like base makeup, from sheer tints to full coverage.",
    note: "Dupes compare the formula, not the shade. Check the brand's own shade chart before you buy.",
    categories: ["Foundation"],
    image: "/images/foundation.svg",
    background: "#f1e2d2",
    onHomeGrid: false,
  },
  {
    slug: "lips",
    title: "Lips",
    text: "Balms, oils, masks and glossy tints.",
    categories: ["Lip"],
    image: "/images/lips.svg",
    background: "#f0d8c6",
  },
  {
    slug: "serums",
    title: "Serums",
    text: "Vitamin C, niacinamide, snail mucin and other concentrated treatments.",
    categories: ["Serums", "Essences"],
    image: "/images/serums.webp",
    background: "#e6d6c0",
    position: "50% 30%",
  },
  {
    slug: "moisturizers",
    title: "Moisturizers",
    text: "Gels and creams for dry, oily and sensitive skin.",
    categories: ["Moisturizers"],
    image: "/images/moisturizers.webp",
    background: "#dcc8b4",
  },
  {
    slug: "sunscreen",
    title: "Sunscreen",
    text: "Daily sun protection, from matte gels to dewy creams.",
    categories: ["Sunscreens"],
    image: "/images/sunscreen.webp",
    background: "#ffffff",
    fit: "contain",
  },
  {
    slug: "face-wash",
    title: "Face wash",
    text: "Cleansers and micellar water for every skin type.",
    categories: ["Cleansers"],
    image: "/images/face-wash.webp",
    background: "#fce4b4",
    position: "50% 40%",
  },
  {
    slug: "clay-masks",
    title: "Clay masks",
    text: "Wash-off masks and face packs for oil and clogged pores.",
    categories: ["Clay Masks"],
    image: "/images/clay-masks.webp",
    background: "#f6f7f2",
    position: "50% 65%",
  },
  {
    slug: "sheet-masks",
    title: "Sheet masks",
    text: "Single-use masks for a quick boost of hydration.",
    categories: ["Sheet Masks"],
    image: "/images/sheet-masks.webp",
    background: "#f5c9a2",
    position: "50% 35%",
  },
  {
    slug: "hair-care",
    title: "Shampoo & conditioner",
    text: "For dandruff, hair fall, frizz and damaged hair.",
    categories: ["Shampoo", "Conditioner", "Hair Care"],
    image: "/images/hair-care.webp",
    background: "#e3d3b4",
    position: "50% 30%",
  },
];

export default PRODUCT_TYPES;

export const typeOf = (product) =>
  PRODUCT_TYPES.find(({ categories }) => categories.includes(product.category));
