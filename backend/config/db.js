import mongoose from "mongoose";

export const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing. Copy .env.example to .env and add your connection string.");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  console.log("Database connected");
};
