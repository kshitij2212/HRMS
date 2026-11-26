import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";

import authRoutes from "./routes/authRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import leaveRoutes from "./routes/leaveRoutes.js";
import { errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();

// Trust Render / reverse proxy for accurate client IP in express-rate-limit
app.set("trust proxy", 1);

// --- Global Security & Parsing Middlewares ---
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN && process.env.CORS_ORIGIN !== "*"
      ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
      : true,
    credentials: true,
  })
);
app.use(express.json());

// --- Health Check ---
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "HRMS API is running.",
    timestamp: new Date().toISOString(),
  });
});

// --- API Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);

// --- 404 Handler ---
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "The requested resource was not found.",
  });
});

// --- Centralized Error Handler ---
app.use(errorHandler);

export default app;
