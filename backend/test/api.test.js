import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_SECRET ||= "test-secret";

const { default: app } = await import("../app.js");
const { default: User } = await import("../models/User.js");
const { default: Pass } = await import("../models/Pass.js");
const { checkTimes } = await import("../services/passes.js");

const PASSWORD = "password1";
const HOUR = 60 * 60 * 1000;
const PHOTO = "data:image/jpeg;base64,AAAA";
const NEW_STUDENT = { name: "Asha", email: "asha@example.com", password: PASSWORD, phone: "98", rollNo: "1", block: "A", room: "1" };
let memoryServer, server, baseUrl, warden, guard, admin;
let counter = 0;

const call = async (method, path, token, body, headers) => {
  const res = await fetch(baseUrl + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }), ...headers },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) };
};

const makeUser = async (role = "student", extra) => {
  const user = await User.create({
    name: role, email: `${role}${++counter}@example.com`, password: await bcrypt.hash(PASSWORD, 4),
    role, status: "active", block: role === "student" ? "A" : undefined, photo: PHOTO, ...extra,
  });
  return { id: String(user._id), token: jwt.sign({ id: user._id, version: 0 }, process.env.JWT_SECRET) };
};

const request = (hoursOut = 0, hoursBack = 10) => ({
  type: "overnight", reason: "Family visit", destination: "Pune",
  outAt: new Date(Date.now() + hoursOut * HOUR), returnBy: new Date(Date.now() + hoursBack * HOUR),
});

const approvedPass = async (hoursOut, hoursBack) => {
  const student = await makeUser();
  const { pass } = (await call("POST", "/passes", student.token, request(hoursOut, hoursBack))).data;
  assert.equal((await call("POST", `/passes/${pass._id}/review`, warden.token, { decision: "approved" })).status, 200);
  const mine = (await call("GET", "/passes/mine", student.token)).data.passes[0];
  return { ...mine, student };
};

before(async () => {
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server-core");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri, { dbName: `gatepass_test_${Date.now()}` });
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  [warden, guard, admin] = [await makeUser("warden"), await makeUser("guard"), await makeUser("admin")];
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server?.close();
  await memoryServer?.stop();
});

test("signing up always creates an unverified student", async () => {
  const { status, data } = await call("POST", "/auth/register", null, { ...NEW_STUDENT, role: "admin", status: "active" });
  assert.equal(status, 201);
  assert.equal(data.user.role, "student");
  assert.equal(data.user.status, "pending");
  assert.equal(data.user.password, undefined);
  assert.equal((await call("POST", "/passes", data.token, request())).status, 403);
  assert.equal((await call("POST", "/auth/register", null, NEW_STUDENT)).status, 409);
});

test("log in checks the password and input", async () => {
  const { email, password } = NEW_STUDENT;
  assert.equal((await call("POST", "/auth/login", null, { email: email.toUpperCase(), password })).status, 200);
  assert.equal((await call("POST", "/auth/login", null, { email, password: "wrong" })).status, 401);
  assert.equal((await call("POST", "/auth/login", null, { email: { $ne: null }, password })).status, 400);
  assert.equal((await call("GET", "/auth/me")).status, 401);
});

test("a student is verified only with a photo, which is then locked", async () => {
  const student = await makeUser("student", { status: "pending", photo: "" });
  const verify = () => call("PUT", `/users/${student.id}/status`, warden.token, { status: "active" });
  assert.equal((await verify()).status, 400);
  assert.equal((await call("PUT", "/auth/photo", student.token, { photo: "data:image/svg+xml;base64,AAAA" })).status, 400);
  assert.equal((await call("PUT", "/auth/photo", student.token, { photo: PHOTO })).status, 200);
  assert.equal((await verify()).status, 200);
  assert.equal((await call("PUT", "/auth/photo", student.token, { photo: PHOTO })).status, 403);
});

test("each role reaches only its own pages", async () => {
  const student = await makeUser();
  const cases = [
    [student.token, "GET", "/passes/requests"], [student.token, "POST", "/gate/lookup"], [student.token, "GET", "/reports"],
    [guard.token, "GET", "/passes/requests"], [guard.token, "GET", "/users/students"],
    [warden.token, "POST", "/gate/lookup"], [warden.token, "GET", "/users/staff"], [warden.token, "POST", "/users/staff"],
  ];
  for (const [token, method, path] of cases) assert.equal((await call(method, path, token, method === "POST" ? {} : undefined)).status, 403, path);
  assert.equal((await call("PUT", `/users/${guard.id}/status`, warden.token, { status: "blocked" })).status, 404);
  assert.equal((await call("PUT", `/users/${admin.id}/status`, admin.token, { status: "blocked" })).status, 404);
});

test("pass types have their own time rules", () => {
  const day = new Date(Date.now() + 24 * HOUR).toISOString().slice(0, 10);
  const at = (time, days = 0) => new Date(new Date(`${day}T${time}:00+05:30`).getTime() + days * 24 * HOUR);
  assert.equal(checkTimes({ type: "day", outAt: at("10:00"), returnBy: at("21:00") }), null);
  assert.match(checkTimes({ type: "day", outAt: at("10:00"), returnBy: at("21:01") }), /9 PM/);
  assert.match(checkTimes({ type: "day", outAt: at("10:00"), returnBy: at("09:00", 1) }), /same day/);
  assert.equal(checkTimes({ type: "home", outAt: at("10:00"), returnBy: at("10:00", 15) }), null);
  assert.match(checkTimes({ type: "home", outAt: at("10:00"), returnBy: at("10:00", 16) }), /15 days/);
  assert.match(checkTimes({ type: "day", outAt: new Date(Date.now() - HOUR), returnBy: at("10:00") }), /past/);
  assert.match(checkTimes({ type: "day", outAt: at("10:00"), returnBy: at("09:00") }), /after/);
});

test("a student can have one open pass at a time", async () => {
  const { token } = await makeUser();
  const { pass } = (await call("POST", "/passes", token, request())).data;
  assert.equal((await call("POST", "/passes", token, request())).status, 409);
  assert.equal((await call("POST", `/passes/${pass._id}/cancel`, (await makeUser()).token)).status, 400);
  assert.equal((await call("POST", `/passes/${pass._id}/cancel`, token)).status, 200);
  assert.equal((await call("POST", "/passes", token, request())).status, 201);
});

test("a request is reviewed once, and a rejection needs a note", async () => {
  const { token } = await makeUser();
  const { pass } = (await call("POST", "/passes", token, request())).data;
  const review = (body) => call("POST", `/passes/${pass._id}/review`, warden.token, body);
  assert.equal((await review({ decision: "rejected" })).status, 400);
  assert.equal((await review({ decision: "rejected", note: "Exams this week" })).status, 200);
  assert.equal((await review({ decision: "approved" })).status, 409);
  const mine = (await call("GET", "/passes/mine", token)).data.passes[0];
  assert.equal(mine.note, "Exams this week");
  assert.equal(mine.token, undefined);
});

test("a pass works for one exit and one return", async () => {
  const pass = await approvedPass();
  const look = async (value) => call("POST", "/gate/lookup", guard.token, { value });
  const byToken = await look(pass.token);
  assert.equal(byToken.data.action, "exit");
  assert.equal(byToken.data.pass.student.photo, PHOTO);
  assert.equal(byToken.data.pass.token, undefined);
  assert.equal((await look(pass.code)).data.pass._id, pass._id);

  const record = (action) => call("POST", `/gate/${pass._id}`, guard.token, { action });
  assert.equal((await record("entry")).status, 409);
  assert.equal((await record("exit")).status, 200);
  assert.equal((await record("exit")).status, 409);
  assert.equal((await call("POST", `/passes/${pass._id}/cancel`, pass.student.token)).status, 400);
  assert.ok((await call("GET", "/passes/outside", warden.token)).data.passes.some(({ _id }) => _id === pass._id));
  assert.equal((await record("entry")).data.lateMinutes, 0);
  assert.equal((await look(pass.token)).data.action, undefined);
  assert.equal((await look(pass.code)).status, 404);
  assert.equal((await call("GET", "/gate/recent", guard.token)).data.logs.length, 2);
});

test("late returns are measured and flagged to the warden", async () => {
  const pass = await approvedPass();
  await call("POST", `/gate/${pass._id}`, guard.token, { action: "exit" });
  await Pass.updateOne({ _id: pass._id }, { returnBy: new Date(Date.now() - 2 * HOUR) });
  assert.equal((await call("POST", `/gate/${pass._id}`, guard.token, { action: "entry" })).data.lateMinutes, 120);
  await Pass.insertMany([1, 2].map(() => ({ ...request(), student: pass.student.id, status: "returned", lateMinutes: 5, entryAt: new Date() })));
  const { pass: next } = (await call("POST", "/passes", pass.student.token, request())).data;
  const { passes } = (await call("GET", "/passes/requests", warden.token)).data;
  const found = passes.find(({ _id }) => _id === next._id);
  assert.deepEqual([found.lateReturns, found.lateWarning], [3, true]);
});

test("early, expired and blocked passes are stopped at the gate", async () => {
  const early = await approvedPass(5, 10);
  assert.match((await call("POST", "/gate/lookup", guard.token, { value: early.token })).data.reason, /too early/);
  assert.equal((await call("POST", `/gate/${early._id}`, guard.token, { action: "exit" })).status, 409);

  const old = await approvedPass();
  await Pass.updateOne({ _id: old._id }, { returnBy: new Date(Date.now() - HOUR) });
  assert.match((await call("POST", "/gate/lookup", guard.token, { value: old.token })).data.reason, /expired/);
  assert.equal((await call("POST", "/passes", old.student.token, request())).status, 201);

  const blocked = await approvedPass();
  await call("PUT", `/users/${blocked.student.id}/status`, warden.token, { status: "blocked" });
  assert.match((await call("POST", "/gate/lookup", guard.token, { value: blocked.token })).data.reason, /blocked/);
  assert.equal((await call("POST", `/gate/${blocked._id}`, guard.token, { action: "exit" })).status, 403);
  assert.equal((await call("GET", "/passes/mine", blocked.student.token)).status, 401);
});

test("only an admin creates staff", async () => {
  const body = { name: "New Guard", email: "newguard@example.com", password: PASSWORD, phone: "98", role: "guard" };
  assert.equal((await call("POST", "/users/staff", admin.token, { ...body, role: "admin" })).status, 400);
  assert.equal((await call("POST", "/users/staff", admin.token, body)).status, 201);
  const { staff } = (await call("GET", "/users/staff", admin.token)).data;
  assert.ok(staff.every((person) => !person.password));
});

test("changing the password ends other sessions", async () => {
  const { token } = await makeUser();
  assert.equal((await call("PUT", "/auth/password", token, { current: "wrong", next: "password2" })).status, 400);
  const { data } = await call("PUT", "/auth/password", token, { current: PASSWORD, next: "password2" });
  assert.equal((await call("GET", "/auth/me", token)).status, 401);
  assert.equal((await call("GET", "/auth/me", data.token)).status, 200);
});

test("the report adds up", async () => {
  const { data } = await call("GET", "/reports?days=30", warden.token);
  assert.equal(data.exitsByHour.reduce((sum, { count }) => sum + count, 0), data.summary.exits);
  assert.equal(data.lateByBlock.reduce((sum, { count }) => sum + count, 0), data.summary.late);
  assert.equal(data.summary.requests, data.passes.length);
  assert.equal((await call("GET", "/reports?days=abc", warden.token)).status, 400);
});

test("other websites are refused and repeated failed logins are blocked", async () => {
  const res = await call("GET", "/auth/me", null, undefined, { Origin: "https://evil.example" });
  assert.equal(res.headers.get("access-control-allow-origin"), null);
  let status;
  for (let i = 0; i < 12; i++) ({ status } = await call("POST", "/auth/login", null, { email: "no@example.com", password: "wrong" }));
  assert.equal(status, 429);
});
