const PLATFORMS = [
  ["Nykaa", (q) => `https://www.nykaa.com/search/result/?q=${encodeURIComponent(q)}`],
  ["Amazon", (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`],
  ["Flipkart", (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`],
  ["Myntra", (q) => `https://www.myntra.com/${q.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`],
  ["Purplle", (q) => `https://www.purplle.com/search?q=${encodeURIComponent(q)}`],
  ["Tira", (q) => `https://www.tirabeauty.com/products/?q=${encodeURIComponent(q)}`],
];

/**
 * Links that search each platform for the product. These platforms don't share live stock
 * publicly, so a link doesn't mean the product is available there.
 */
export function platformLinks({ brand, name }) {
  const query = `${brand.replace(/\s*\(.*\)/, "")} ${name}`.replace(/[%+&,:]/g, " ").replace(/\s+/g, " ").trim();
  return PLATFORMS.map(([platform, url]) => ({ platform, url: url(query) }));
}

export const hostname = (url) => new URL(url).hostname.replace(/^www\./, "");

export const formatDate = (isoDate) =>
  new Date(isoDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
