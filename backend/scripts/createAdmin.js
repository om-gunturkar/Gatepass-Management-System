import readline from "node:readline/promises";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { createUser, personSchema } from "../controllers/authController.js";

const input = readline.createInterface({ input: process.stdin, output: process.stdout });

try {
  await connectDB();
  const data = personSchema.parse({
    name: await input.question("Admin name: "),
    email: await input.question("Admin email: "),
    phone: await input.question("Admin phone: "),
    password: await input.question("Password (at least 8 characters): "),
  });
  await createUser({ ...data, role: "admin", status: "active" });
  console.log("Admin created. You can log in now.");
} catch (err) {
  console.error("Admin not created:", err.issues?.[0].message || err.message);
  process.exitCode = 1;
} finally {
  input.close();
  await mongoose.disconnect();
}
