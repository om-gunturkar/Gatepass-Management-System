import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { JWT_SECRET } from "../config/env.js";
import { HttpError } from "./errors.js";

const readToken = (header = "") => {
  try {
    return jwt.verify(header.replace(/^Bearer /, ""), JWT_SECRET);
  } catch {
    throw new HttpError(401, "Please log in again");
  }
};

export const requireLogin = async (req, res, next) => {
  const { id, version } = readToken(req.headers.authorization);
  const user = await User.findById(id);
  if (!user || user.tokenVersion !== version) throw new HttpError(401, "Please log in again");
  if (user.status === "blocked") throw new HttpError(401, "Your account is blocked. Contact the hostel office.");
  req.user = user;
  next();
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, "You don't have access to this");
  next();
};
