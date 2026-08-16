/**
 * seed.js
 * Loads /data/mock_products.json into MongoDB Atlas via the Product model.
 * Run with: npm run seed
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import Product from "./models/Product.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "..", "data", "mock_products.json");

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set in .env");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB Atlas.");

  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const products = JSON.parse(raw);

  await Product.deleteMany({});
  console.log("Cleared existing products.");

  // Map "Lip" / "Massage Tools" category strings exactly as in mock data
  const inserted = await Product.insertMany(
    products.map((p) => ({
      name: p.name,
      brand: p.brand,
      category: p.category,
      origin: p.origin,
      price_usd: p.price_usd,
      ingredients: p.ingredients,
      image: p.image,
    }))
  );

  console.log(`Seeded ${inserted.length} products into MongoDB Atlas.`);
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
