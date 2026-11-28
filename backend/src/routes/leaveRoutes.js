import { Router } from "express";
import {
  applyLeave,
  getMyLeaves,
  getLeaveById,
  getAllLeaves,
  updateLeave,
  updateLeaveStatus,
  deleteLeave,
  createLeaveSchema,
  updateLeaveSchema,
  statusUpdateSchema,
} from "../controllers/leaveController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.use(authenticate);

router.post("/", validate(createLeaveSchema), applyLeave);

router.get("/my", getMyLeaves);

router.get("/", requireRole(["ADMIN"]), getAllLeaves);

router.get("/:id", getLeaveById);

router.put("/:id", validate(updateLeaveSchema), updateLeave);

router.patch("/:id/status", requireRole(["ADMIN"]), validate(statusUpdateSchema), updateLeaveStatus);

router.delete("/:id", deleteLeave);

export default router;
