import mongoose from "mongoose";
import { BLOCKS, ROLES } from "../config/rules.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "student" },
    status: { type: String, enum: ["pending", "active", "blocked"], default: "pending" },
    rollNo: { type: String, trim: true },
    block: { type: String, enum: BLOCKS },
    room: { type: String, trim: true },
    phone: { type: String, trim: true },
    photo: { type: String, default: "", select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
