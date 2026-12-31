import crypto from "node:crypto";
import "dotenv/config";

export const isProduction = process.env.NODE_ENV === "production";

const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (isProduction) throw new Error("JWT_SECRET is missing. Add it to the server's environment variables.");
  console.warn("JWT_SECRET is missing from .env, so everyone is logged out each time the server restarts");
  return crypto.randomBytes(32).toString("hex");
};

export const JWT_SECRET = getJwtSecret();

export const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
