import { Router } from "express";
import {
  checkIn,
  checkOut,
  getTodayStatus,
  getMyAttendance,
  getMonthlySummary,
  getAllAttendances,
} from "../controllers/attendanceController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = Router();

router.use(authenticate);

router.post("/check-in", checkIn);
router.post("/check-out", checkOut);
router.get("/today", getTodayStatus);
router.get("/my", getMyAttendance);
router.get("/summary", getMonthlySummary);

router.get("/all", requireRole(["ADMIN"]), getAllAttendances);

export default router;
