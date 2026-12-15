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
        "Cleansers",
        "Essences",
        "Exfoliants",
        "Foundation",
        "Hair Care",
        "Lip",
        "Massage Tools",
        "Moisturizers",
        "Serums",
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
  },
  { timestamps: true }
);

// Supports simple text lookups from the gateway if ever needed
ProductSchema.index({ name: "text", brand: "text" });

export default mongoose.model("Product", ProductSchema);
