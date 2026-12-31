import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import { isProduction } from "../config/env.js";
import { BLOCKS } from "../config/rules.js";
import Pass from "../models/Pass.js";
import User from "../models/User.js";
import { createGateKeys } from "../services/passes.js";

const PASSWORD = "password123";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NAMES = ["Aarav Patil", "Diya Kulkarni", "Kabir Shaikh", "Meera Joshi", "Rohan Deshmukh", "Sara Fernandes", "Vihaan More", "Ananya Iyer", "Arjun Pawar", "Isha Gaikwad", "Neel Shah", "Tara Bose"];
const TRIPS = [["day", "Buying books", "FC Road"], ["day", "Movie with friends", "Phoenix Mall"], ["overnight", "Cousin's birthday", "Kothrud"], ["home", "Festival at home", "Nashik"], ["day", "Doctor's visit", "City Hospital"]];
const EXIT_HOURS = [17, 10, 18, 16, 17, 11, 18, 17, 9, 19, 17, 16];

const seed = async () => {
  if (isProduction) throw new Error("Sample data can't be added in production");
  await connectDB();
  if (await User.exists({})) throw new Error("The database already has users, so nothing was changed");

  const password = await bcrypt.hash(PASSWORD, 10);
  const base = { password, status: "active", phone: "9800000000" };
  const [, warden] = await User.create(
    [["Admin", "admin"], ["Sunita Rao", "warden"], ["Ramesh Jadhav", "guard"]].map(([name, role]) => ({
      ...base, name, role, email: `${role}@example.com`,
    }))
  );
  const students = await User.create(
    NAMES.map((name, index) => ({
      ...base,
      name,
      email: index ? `student${index + 1}@example.com` : "student@example.com",
      rollNo: `CE26${String(index + 1).padStart(3, "0")}`,
      block: BLOCKS[index % BLOCKS.length],
      room: String(101 + index),
    }))
  );

  const midnight = Math.floor((Date.now() + 5.5 * HOUR) / DAY) * DAY - 5.5 * HOUR;
  const history = Array.from({ length: 60 }, (_, index) => {
    const [type, reason, destination] = TRIPS[index % TRIPS.length];
    const outAt = new Date(midnight - (1 + (index % 28)) * DAY + EXIT_HOURS[index % EXIT_HOURS.length] * HOUR);
    const returnBy = new Date(type === "day" ? outAt.getTime() + 2 * HOUR : outAt.getTime() + 20 * HOUR);
    const lateMinutes = index % 7 === 0 ? 15 + index : 0;
    return {
      student: students[(index * 5) % students.length]._id,
      type, reason, destination, outAt, returnBy, lateMinutes,
      status: "returned",
      reviewedBy: warden._id,
      createdAt: new Date(outAt.getTime() - 6 * HOUR),
      reviewedAt: new Date(outAt.getTime() - 5 * HOUR),
      exitAt: outAt,
      entryAt: new Date(returnBy.getTime() + (lateMinutes || -10) * 60000),
    };
  }).filter(({ entryAt }) => entryAt < Date.now());

  const now = Date.now();
  const open = [
    { student: students[1]._id, type: "overnight", reason: "Family function", destination: "Hadapsar", outAt: now + 3 * HOUR, returnBy: now + 26 * HOUR, status: "pending" },
    { student: students[7]._id, type: "home", reason: "Sister's wedding", destination: "Kolhapur", outAt: now + DAY, returnBy: now + 5 * DAY, status: "pending" },
    { student: students[2]._id, type: "overnight", reason: "Project work", destination: "Wakad", outAt: now - 20 * HOUR, returnBy: now - 2 * HOUR, status: "out", exitAt: now - 20 * HOUR },
    { student: students[4]._id, type: "overnight", reason: "Visiting uncle", destination: "Baner", outAt: now - 3 * HOUR, returnBy: now + 20 * HOUR, status: "out", exitAt: now - 3 * HOUR },
  ];
  for (const pass of open) {
    const reviewed = pass.status === "out" && { ...(await createGateKeys()), reviewedBy: warden._id, reviewedAt: pass.outAt - HOUR };
    history.push({ ...pass, ...reviewed, active: true });
  }
  await Pass.insertMany(history);
  console.log(`Sample data added. Every password is ${PASSWORD}`);
  console.log("Log in as admin@example.com, warden@example.com, guard@example.com or student@example.com");
};

try {
  await seed();
} catch (err) {
  console.error("Sample data not added:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
