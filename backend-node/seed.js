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

  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  const products = JSON.parse(raw).map((p) => new Product(p));
  if (products.length === 0) {
    throw new Error("No products in the data file; existing products were not touched.");
  }

  // Validate everything before connecting, so bad data can't affect the database.
  for (const product of products) {
    const invalid = product.validateSync();
    if (invalid) {
      throw new Error(`Invalid product "${product.brand} ${product.name}": ${invalid.message}`);
    }
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB.");

  // Insert the new products before removing the old ones, so a failed insert
  // never leaves the collection empty.
  const newIds = products.map((p) => p._id);
  try {
    await Product.insertMany(products);
  } catch (err) {
    await Product.deleteMany({ _id: { $in: newIds } });
    throw err;
  }
  const { deletedCount } = await Product.deleteMany({ _id: { $nin: newIds } });

  console.log(`Seeded ${products.length} products, replaced ${deletedCount} old ones.`);
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
