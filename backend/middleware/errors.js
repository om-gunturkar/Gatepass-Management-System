import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => res.status(404).json({ message: "Not found" });

export const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) return res.status(400).json({ message: err.issues[0].message });
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid ID" });
  if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: "Server error" });
};
