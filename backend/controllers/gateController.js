import { z } from "zod";
import GateLog from "../models/GateLog.js";
import Pass from "../models/Pass.js";
import User from "../models/User.js";
import { HttpError } from "../middleware/errors.js";
import { expireOldPasses, getGateAction } from "../services/passes.js";

const lookupSchema = z.object({ value: z.string("Scan a pass or type its code").trim().min(6, "Type all 6 digits").max(64) });
const actionSchema = z.object({ action: z.enum(["exit", "entry"], "Invalid action") });

export const lookupPass = async (req, res) => {
  const { value } = lookupSchema.parse(req.body);
  await expireOldPasses();
  const pass = await Pass.findOne(/^\d{6}$/.test(value) ? { code: value, active: true } : { token: value }).lean();
  if (!pass) throw new HttpError(404, "No valid pass matches this code");

  const student = await User.findById(pass.student).select("name rollNo block room status +photo").lean();
  if (!student) throw new HttpError(404, "No valid pass matches this code");
  const next = getGateAction(pass);
  if (next.action === "exit" && student.status !== "active") {
    Object.assign(next, { action: undefined, reason: "This student's account is blocked" });
  }
  res.json({ pass: { ...pass, student }, ...next });
};

export const recordGate = async (req, res) => {
  const { action } = actionSchema.parse(req.body);
  await expireOldPasses();
  const pass = await Pass.findById(req.params.id);
  if (!pass) throw new HttpError(404, "Pass not found");
  const next = getGateAction(pass);
  if (next.action !== action) throw new HttpError(409, next.reason || "This pass was already scanned. Scan it again.");

  const now = new Date();
  if (action === "exit") {
    const student = await User.findById(pass.student);
    if (student?.status !== "active") throw new HttpError(403, "This student's account is blocked");
  }
  const lateMinutes = Math.max(0, Math.floor((now - pass.returnBy) / 60000));
  const update =
    action === "exit"
      ? { $set: { status: "out", exitAt: now } }
      : { $set: { status: "returned", entryAt: now, lateMinutes }, $unset: { active: 1 } };
  const { modifiedCount } = await Pass.updateOne({ _id: pass._id, status: pass.status }, update);
  if (!modifiedCount) throw new HttpError(409, "This pass was already scanned. Scan it again.");

  await GateLog.create({ pass: pass._id, student: pass.student, guard: req.user._id, action, at: now });
  res.json({ message: action === "exit" ? "Exit recorded" : "Return recorded", lateMinutes: action === "entry" ? lateMinutes : 0 });
};

export const getRecent = async (req, res) => {
  const logs = await GateLog.find().sort({ at: -1 }).limit(10).populate("student", "name rollNo").lean();
  res.json({ logs: logs.filter(({ student }) => student) });
};
