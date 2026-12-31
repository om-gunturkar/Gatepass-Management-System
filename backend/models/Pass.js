import mongoose from "mongoose";
import { PASS_TYPES } from "../config/rules.js";

const { ObjectId } = mongoose.Schema.Types;

const passSchema = new mongoose.Schema(
  {
    student: { type: ObjectId, ref: "User", required: true },
    type: { type: String, enum: Object.keys(PASS_TYPES), required: true },
    reason: { type: String, required: true },
    destination: { type: String, required: true },
    outAt: { type: Date, required: true },
    returnBy: { type: Date, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "out", "returned", "rejected", "cancelled", "expired"],
      default: "pending",
    },
    // Set while a pass is in use, so a student can only have one at a time
    active: { type: Boolean },
    reviewedBy: { type: ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    note: { type: String, default: "" },
    token: { type: String, select: false },
    code: { type: String, select: false },
    exitAt: { type: Date },
    entryAt: { type: Date },
    lateMinutes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

passSchema.index({ student: 1 }, { unique: true, partialFilterExpression: { active: true } });
passSchema.index({ status: 1, returnBy: 1 });

export default mongoose.model("Pass", passSchema);
