import mongoose from "mongoose";

const { Schema } = mongoose;

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      required: true,
      enum: ["Moisturizers", "Serums", "Sunscreens", "Lip", "Massage Tools", "Foundation"],
    },
    origin: {
      type: String,
      required: true,
      enum: ["International", "Indian"],
    },
    price_usd: { type: Number, required: true, min: 0 },
    ingredients: { type: String, required: true },
    image: { type: String },
  },
  { timestamps: true }
);

// Supports simple text lookups from the gateway if ever needed
ProductSchema.index({ name: "text", brand: "text" });

export default mongoose.model("Product", ProductSchema);
