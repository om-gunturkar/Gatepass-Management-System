import { z } from "zod";
import Pass from "../models/Pass.js";
import { LATE_WARNING_COUNT, PASS_TYPES } from "../config/rules.js";
import { HttpError } from "../middleware/errors.js";
import { checkTimes, countLateReturns, createGateKeys, expireOldPasses } from "../services/passes.js";

const STUDENT = "name rollNo block room phone";

const passSchema = z.object({
  type: z.enum(Object.keys(PASS_TYPES), "Choose a pass type"),
  reason: z.string("Reason is required").trim().min(3, "Add a short reason").max(300, "Reason is too long"),
  destination: z.string("Destination is required").trim().min(2, "Add where you're going").max(100, "Destination is too long"),
  outAt: z.coerce.date("Choose when you're leaving"),
  returnBy: z.coerce.date("Choose when you'll be back"),
});

const reviewSchema = z.object({
  decision: z.enum(["approved", "rejected"], "Choose approve or reject"),
  note: z.string().trim().max(300, "Note is too long").default(""),
});

export const createPass = async (req, res) => {
  if (req.user.status !== "active") throw new HttpError(403, "The warden needs to verify your account first");
  const data = passSchema.parse(req.body);
  const problem = checkTimes(data);
  if (problem) throw new HttpError(400, problem);

  await expireOldPasses();
  const busy = new HttpError(409, "You already have an open pass. Finish or cancel it first.");
  if (await Pass.exists({ student: req.user._id, active: true })) throw busy;
  try {
    res.status(201).json({ pass: await Pass.create({ ...data, student: req.user._id, active: true }) });
  } catch (err) {
    throw err.code === 11000 ? busy : err;
  }
};

export const getMyPasses = async (req, res) => {
  await expireOldPasses();
  const passes = await Pass.find({ student: req.user._id })
    .select("+token +code")
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("reviewedBy", "name")
    .lean();

  res.json({
    passes: passes.map(({ token, code, ...pass }) =>
      ["approved", "out"].includes(pass.status) ? { ...pass, token, code } : pass
    ),
  });
};

export const cancelPass = async (req, res) => {
  const { modifiedCount } = await Pass.updateOne(
    { _id: req.params.id, student: req.user._id, status: { $in: ["pending", "approved"] } },
    { $set: { status: "cancelled" }, $unset: { active: 1 } }
  );
  if (!modifiedCount) throw new HttpError(400, "This pass can't be cancelled");
  res.json({ message: "Pass cancelled" });
};

export const getRequests = async (req, res) => {
  await expireOldPasses();
  const passes = await Pass.find({ status: "pending" }).sort({ outAt: 1 }).populate("student", STUDENT).lean();
  const late = await countLateReturns(passes.map(({ student }) => student?._id));
  res.json({
    passes: passes
      .filter(({ student }) => student)
      .map((pass) => {
        const lateReturns = late[pass.student._id] || 0;
        return { ...pass, lateReturns, lateWarning: lateReturns >= LATE_WARNING_COUNT };
      }),
  });
};

export const reviewPass = async (req, res) => {
  const { decision, note } = reviewSchema.parse(req.body);
  if (decision === "rejected" && !note) throw new HttpError(400, "Add a note so the student knows why");

  await expireOldPasses();
  const review = { status: decision, note, reviewedBy: req.user._id, reviewedAt: new Date() };
  const update =
    decision === "approved"
      ? { $set: { ...review, ...(await createGateKeys()) } }
      : { $set: review, $unset: { active: 1 } };
  const { modifiedCount } = await Pass.updateOne({ _id: req.params.id, status: "pending" }, update);
  if (!modifiedCount) throw new HttpError(409, "This request was already handled or has expired");
  res.json({ message: decision === "approved" ? "Pass approved" : "Pass rejected" });
};

export const getOutside = async (req, res) => {
  const passes = await Pass.find({ status: "out" }).sort({ returnBy: 1 }).populate("student", STUDENT).lean();
  res.json({ passes: passes.filter(({ student }) => student) });
};
