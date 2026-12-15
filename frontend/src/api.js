import axios from "axios";

const SEARCH_URL = (
  import.meta.env.VITE_API_URL || "https://dermadupe-python.onrender.com/cluster/search"
).replace(/\/+$/, "");

// VITE_API_URL may point at FastAPI (/cluster/search) or at the Node gateway
// (/api/search). Suggestions sit next to it in each case.
const SUGGEST_URL = SEARCH_URL.endsWith("/cluster/search")
  ? SEARCH_URL.replace(/search$/, "suggest")
  : `${SEARCH_URL}/suggest`;

const get = async (url, params) => (await axios.get(url, { params })).data;

export const searchDupes = (q) => get(SEARCH_URL, { q });
export const getSuggestions = async (q) => (await get(SUGGEST_URL, { q })).suggestions || [];

/** The search server sleeps when idle, so wake it before the visitor searches. */
export const wakeSearchServer = () => getSuggestions("a").catch(() => {});
