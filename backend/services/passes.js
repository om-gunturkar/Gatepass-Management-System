import crypto from "node:crypto";
import Pass from "../models/Pass.js";
import { EARLY_EXIT_MINUTES, LATE_WARNING_DAYS, PASS_TYPES } from "../config/rules.js";
import { daysAgo, daysApart, indiaMinutes } from "./time.js";

const MINUTE = 60 * 1000;

export const expireOldPasses = () =>
  Pass.updateMany(
    { status: { $in: ["pending", "approved"] }, returnBy: { $lt: new Date() } },
    { $set: { status: "expired" }, $unset: { active: 1 } }
  );

export const checkTimes = ({ type, outAt, returnBy }) => {
  const { label, maxDays, returnHour } = PASS_TYPES[type];
  if (outAt < Date.now() - 5 * MINUTE) return "Leaving time can't be in the past";
  if (daysApart(new Date(), outAt) > 30) return "You can request a pass up to 30 days ahead";
  if (returnBy <= outAt) return "Return time must be after the leaving time";
  if (daysApart(outAt, returnBy) > maxDays) {
    return maxDays ? `${label} can be up to ${maxDays} days` : `${label} must end on the same day`;
  }
  if (returnHour && indiaMinutes(returnBy) > returnHour * 60) return `${label} must end by ${returnHour - 12} PM`;
  return null;
};

export const createGateKeys = async () => {
  const token = crypto.randomBytes(24).toString("base64url");
  let code;
  do {
    code = String(crypto.randomInt(100000, 1000000));
  } while (await Pass.exists({ code, active: true }));
  return { token, code };
};

export const getGateAction = (pass, now = new Date()) => {
  if (pass.status === "out") return { action: "entry" };
  if (pass.status !== "approved") return { reason: `This pass is ${pass.status}` };
  if (now < pass.outAt.getTime() - EARLY_EXIT_MINUTES * MINUTE) return { reason: "It's too early to leave on this pass" };
  return { action: "exit" };
};

export const countLateReturns = async (studentIds) => {
  const late = await Pass.find({
    student: { $in: studentIds },
    lateMinutes: { $gt: 0 },
    entryAt: { $gte: daysAgo(LATE_WARNING_DAYS) },
  }).select("student").lean();

  const counts = {};
  for (const { student } of late) counts[student] = (counts[student] || 0) + 1;
  return counts;
};
