import mongoose from "mongoose";

const { Schema } = mongoose;

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      required: true,
      enum: [
        "Clay Masks",
        "Cleansers",
        "Conditioner",
        "Essences",
        "Exfoliants",
        "Foundation",
        "Hair Care",
        "Lip",
        "Massage Tools",
        "Moisturizers",
        "Peels",
        "Serums",
        "Shampoo",
        "Sheet Masks",
        "Sunscreens",
        "Toners",
      ],
    },
    origin: {
      type: String,
      required: true,
      enum: ["International", "Indian"],
    },
    price_inr: { type: Number, required: true, min: 0 },
    ingredients: { type: String, required: true },
    concerns: { type: [String], default: [] },
    skin_types: { type: [String], default: [] },
    key_benefits: { type: String, default: "" },
    image: { type: String },
    product_url: { type: String },
    size: { type: String },
    // Stock on the brand's own store when data/refresh_prices.py last ran
    in_stock: { type: Boolean },
    checked_on: { type: String },
  },
  { timestamps: true }
);

// Supports simple text lookups from the gateway if ever needed
ProductSchema.index({ name: "text", brand: "text" });

export default mongoose.model("Product", ProductSchema);
