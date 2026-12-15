import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import productRoutes from "./routes/products.js";
import searchRoutes from "./routes/search.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/search", searchRoutes);
app.use("/api/products", productRoutes);

app.listen(PORT, () => {
  console.log(`Dermadupe API gateway running on http://localhost:${PORT}`);
});

// Not awaited: a slow or unreachable database must not delay startup.
connectDB();
