import express from "express";
import { requireLogin, requireRole } from "../middleware/auth.js";
import { loginLimit, registerLimit } from "../middleware/limits.js";
import * as auth from "../controllers/authController.js";
import * as gate from "../controllers/gateController.js";
import * as passes from "../controllers/passController.js";
import * as users from "../controllers/userController.js";
import { getReport } from "../controllers/reportController.js";

const student = requireRole("student");
const warden = requireRole("warden", "admin");
const guard = requireRole("guard", "admin");
const admin = requireRole("admin");

const router = express.Router();

router.post("/auth/register", registerLimit, auth.register);
router.post("/auth/login", loginLimit, auth.login);

router.use(requireLogin);

router.get("/auth/me", auth.getMe);
router.put("/auth/photo", auth.updatePhoto);
router.put("/auth/password", loginLimit, auth.changePassword);

router.post("/passes", student, passes.createPass);
router.get("/passes/mine", student, passes.getMyPasses);
router.post("/passes/:id/cancel", student, passes.cancelPass);
router.get("/passes/requests", warden, passes.getRequests);
router.get("/passes/outside", warden, passes.getOutside);
router.post("/passes/:id/review", warden, passes.reviewPass);

router.post("/gate/lookup", guard, gate.lookupPass);
router.get("/gate/recent", guard, gate.getRecent);
router.post("/gate/:id", guard, gate.recordGate);

router.get("/users/students", warden, users.getStudents);
router.get("/users/staff", admin, users.getStaff);
router.post("/users/staff", admin, users.createStaff);
router.put("/users/:id/status", warden, users.updateStatus);

router.get("/reports", warden, getReport);

export default router;
