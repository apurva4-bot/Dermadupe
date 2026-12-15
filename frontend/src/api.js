import axios from "axios";

const SEARCH_URL = (
  import.meta.env.VITE_API_URL || "https://dermadupe-python.onrender.com/cluster/search"
).replace(/\/+$/, "");

// VITE_API_URL may point at FastAPI (/cluster/search) or at the Node gateway
// (/api/search). The other endpoints sit next to it in each case.
const usesFastApi = SEARCH_URL.endsWith("/cluster/search");
const SUGGEST_URL = usesFastApi
  ? SEARCH_URL.replace(/search$/, "suggest")
  : `${SEARCH_URL}/suggest`;
const PRODUCTS_URL = SEARCH_URL.replace(usesFastApi ? /\/cluster\/search$/ : /\/search$/, "/products");

const get = async (url, params) => (await axios.get(url, { params })).data;

export const searchDupes = (q) => get(SEARCH_URL, { q });
export const getSuggestions = async (q) => (await get(SUGGEST_URL, { q })).suggestions || [];
export const getProduct = (slug) => get(`${PRODUCTS_URL}/${encodeURIComponent(slug)}`);

// The catalogue is shared by several pages, so it is fetched once per visit.
let catalogue = null;
export const getProducts = () => {
  catalogue ??= get(PRODUCTS_URL)
    .then((data) => data.products)
    .catch((err) => {
      catalogue = null;
      throw err;
    });
  return catalogue;
};
