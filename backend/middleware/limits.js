import { rateLimit } from "express-rate-limit";

const createLimit = (minutes, limit, message, options) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message },
    ...options,
  });

export const loginLimit = createLimit(15, 10, "Too many failed attempts. Try again in 15 minutes.", {
  skipSuccessfulRequests: true,
});

export const registerLimit = createLimit(60, 30, "Too many new accounts. Try again later.");
