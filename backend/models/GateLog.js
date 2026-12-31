import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const gateLogSchema = new mongoose.Schema({
  pass: { type: ObjectId, ref: "Pass", required: true },
  student: { type: ObjectId, ref: "User", required: true },
  guard: { type: ObjectId, ref: "User", required: true },
  action: { type: String, enum: ["exit", "entry"], required: true },
  at: { type: Date, default: Date.now },
});

gateLogSchema.index({ at: -1 });

export default mongoose.model("GateLog", gateLogSchema);
