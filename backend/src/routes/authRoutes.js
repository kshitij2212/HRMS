import { Router } from "express";
import {
  register,
  login,
  getMe,
  getAllUsers,
  updateUserStatus,
  adminCreateUser,
  registerSchema,
  loginSchema,
  userStatusSchema,
  adminCreateUserSchema,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validate.js";
import rateLimit from "express-rate-limit";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register", validate(registerSchema), register);

router.post("/login", loginLimiter, validate(loginSchema), login);

router.get("/me", authenticate, getMe);

router.get("/users", authenticate, requireRole(["ADMIN"]), getAllUsers);
router.post("/users", authenticate, requireRole(["ADMIN"]), validate(adminCreateUserSchema), adminCreateUser);
router.patch("/users/:id/status", authenticate, requireRole(["ADMIN"]), validate(userStatusSchema), updateUserStatus);

export default router;
