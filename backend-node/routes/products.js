import { Router } from "express";
import axios from "axios";

const router = Router();
const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || "http://localhost:8000";

async function proxy(res, path) {
  try {
    const { data } = await axios.get(`${PYTHON_SERVICE_URL}${path}`, { timeout: 8000 });
    return res.status(200).json(data);
  } catch (err) {
    if (err.response?.status === 404) {
      return res.status(404).json({ error: "Product not found." });
    }
    console.error("Products proxy error:", err.message);
    return res.status(502).json({ error: "Failed to load products." });
  }
}

/** GET /api/products - the whole catalogue */
router.get("/", (req, res) => proxy(res, "/products"));

/** GET /api/products/:slug - one product with its dupes */
router.get("/:slug", (req, res) =>
  proxy(res, `/products/${encodeURIComponent(req.params.slug)}`)
);

export default router;
