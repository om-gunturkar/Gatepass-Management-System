import { z } from "zod";
import User from "../models/User.js";
import { HttpError } from "../middleware/errors.js";
import { createUser, personSchema } from "./authController.js";

const statusSchema = z.object({ status: z.enum(["active", "blocked"], "Invalid status") });
const staffSchema = personSchema.extend({ role: z.enum(["warden", "guard"], "Choose a role") });

export const getStudents = async (req, res) => {
  const [waiting, students] = await Promise.all([
    User.find({ role: "student", status: "pending" }).select("+photo").sort({ createdAt: 1 }).limit(50).lean(),
    User.find({ role: "student", status: { $ne: "pending" } }).sort({ name: 1 }).lean(),
  ]);
  res.json({ waiting, students });
};

export const getStaff = async (req, res) => {
  res.json({ staff: await User.find({ role: { $in: ["warden", "guard"] } }).sort({ role: 1, name: 1 }).lean() });
};

export const createStaff = async (req, res) => {
  const user = await createUser({ ...staffSchema.parse(req.body), status: "active" });
  res.status(201).json({ user: { _id: user._id, name: user.name, email: user.email, role: user.role } });
};

export const updateStatus = async (req, res) => {
  const { status } = statusSchema.parse(req.body);
  const user = await User.findById(req.params.id).select("+photo");
  const canManage = user && (user.role === "student" || (req.user.role === "admin" && user.role !== "admin"));
  if (!canManage) throw new HttpError(404, "User not found");
  if (user.role === "student" && user.status === "pending" && status === "active" && !user.photo) {
    throw new HttpError(400, "This student hasn't added a photo yet");
  }
  user.status = status;
  await user.save();
  res.json({ message: status === "active" ? `${user.name} can now use the app` : `${user.name} is blocked` });
};
