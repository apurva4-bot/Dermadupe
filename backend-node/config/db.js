import mongoose from "mongoose";

// Search is served by the Python service, so MongoDB is optional: a failed
// connection is logged and the gateway keeps running.
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MONGODB_URI not set - skipping MongoDB connection.");
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log("MongoDB Atlas connected.");
  } catch (err) {
    console.error("MongoDB connection error (continuing without it):", err.message);
  }
}
