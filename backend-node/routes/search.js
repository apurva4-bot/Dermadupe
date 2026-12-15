import { Router } from "express";
import axios from "axios";

const router = Router();
const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || "http://localhost:8000";

// Express parses repeated params (?q=a&q=b) as an array and ?q[x]=1 as an
// object, so anything that isn't a plain string is treated as missing.
function readQuery(req) {
  return typeof req.query.q === "string" ? req.query.q.trim() : "";
}

/**
 * GET /api/search/suggest?q=<query>
 * Autocomplete endpoint proxying to Python service
 */
router.get("/suggest", async (req, res) => {
  const query = readQuery(req);
  if (!query) {
    return res.status(200).json({ suggestions: [] });
  }

  try {
    const { data } = await axios.get(`${PYTHON_SERVICE_URL}/cluster/suggest`, {
      params: { q: query },
      timeout: 5000,
    });
    return res.status(200).json(data);
  } catch (err) {
    console.error("Suggest proxy error:", err.message);
    return res.status(200).json({ suggestions: [] });
  }
});

/**
 * GET /api/search?q=<product, brand, concern, or ingredient>
 * Proxy search request to Python FastAPI engine
 */
router.get("/", async (req, res) => {
  const query = readQuery(req);

  if (!query) {
    return res.status(400).json({ error: "Query parameter 'q' is required." });
  }

  try {
    const { data } = await axios.get(`${PYTHON_SERVICE_URL}/cluster/search`, {
      params: { q: query },
      timeout: 8000,
    });
    return res.status(200).json(data);
  } catch (err) {
    if (err.code === "ECONNREFUSED") {
      return res.status(503).json({
        error: "Data mining service is unavailable. Please try again shortly.",
      });
    }
    console.error("Search proxy error:", err.message);
    return res.status(502).json({ error: "Failed to fetch dupe results." });
  }
});

export default router;
