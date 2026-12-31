import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/env.js";
import { BLOCKS } from "../config/rules.js";
import { HttpError } from "../middleware/errors.js";

const text = (label, max = 80) =>
  z.string(`${label} is required`).trim().min(1, `${label} is required`).max(max, `${label} is too long`);
const email = z.string("Email is required").trim().toLowerCase().pipe(z.email("Enter a valid email"));
export const password = z
  .string("Password is required")
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password is too long");

export const personSchema = z.object({ name: text("Name"), email, password, phone: text("Phone", 20) });

const studentSchema = personSchema.extend({
  rollNo: text("Roll number", 30),
  block: z.enum(BLOCKS, "Choose your hostel block"),
  room: text("Room", 10),
});

const photoSchema = z.object({
  photo: z
    .string("Choose a photo")
    .max(90000, "Choose a smaller photo")
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/, "Choose a valid photo"),
});

const createToken = (user) => jwt.sign({ id: user._id, version: user.tokenVersion }, JWT_SECRET, { expiresIn: "7d" });

const toProfile = async (id) => {
  const { _id, name, email, role, status, rollNo, block, room, phone, photo } = await User.findById(id).select("+photo");
  return { _id, name, email, role, status, rollNo, block, room, phone, photo };
};

export const createUser = async (data) => {
  if (await User.exists({ email: data.email })) throw new HttpError(409, "An account with this email already exists");
  return User.create({ ...data, password: await bcrypt.hash(data.password, 10) });
};

export const register = async (req, res) => {
  const user = await createUser({ ...studentSchema.parse(req.body), role: "student", status: "pending" });
  res.status(201).json({ token: createToken(user), user: await toProfile(user._id) });
};

export const login = async (req, res) => {
  const data = z.object({ email, password: z.string("Password is required") }).parse(req.body);
  const user = await User.findOne({ email: data.email }).select("+password");
  if (!user || !(await bcrypt.compare(data.password, user.password))) {
    throw new HttpError(401, "Email or password is incorrect");
  }
  if (user.status === "blocked") throw new HttpError(403, "Your account is blocked. Contact the hostel office.");
  res.json({ token: createToken(user), user: await toProfile(user._id) });
};

export const getMe = async (req, res) => {
  res.json({ user: await toProfile(req.user._id) });
};

export const updatePhoto = async (req, res) => {
  if (req.user.role === "student" && req.user.status === "active") {
    throw new HttpError(403, "Your photo is locked because the warden has verified it");
  }
  req.user.photo = photoSchema.parse(req.body).photo;
  await req.user.save();
  res.json({ user: await toProfile(req.user._id) });
};

export const changePassword = async (req, res) => {
  const data = z.object({ current: z.string("Current password is required"), next: password }).parse(req.body);
  const user = await User.findById(req.user._id).select("+password");
  if (!(await bcrypt.compare(data.current, user.password))) throw new HttpError(400, "Current password is incorrect");
  user.password = await bcrypt.hash(data.next, 10);
  user.tokenVersion += 1;
  await user.save();
  res.json({ token: createToken(user) });
};
