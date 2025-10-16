import express from "express";
import cors, { CorsOptions } from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import userRoutes from "./routes/user.routes";
import appointmentRoutes from "./routes/appointment.routes";
import serviceRoutes from "./routes/service.routes";
import appointmentNoteRoutes from "./routes/appointmentNote.routes";
import { errorHandler } from "./middleware/errorHandler";
import { startReminderCron } from "./jobs/reminder.cron";

dotenv.config();

const app = express();

const allowedOrigins = [
  "https://front-unimas-v2.up.railway.app", // tu front web en Railway
  "capacitor://localhost",                  // app móvil (Android/iOS)
  "ionic://localhost",                      // modo preview de Ionic
  "http://localhost:5173"                   // desarrollo local
];

// Middleware manual — evita errores 502 en Railway
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  // 🚀 Manejo inmediato de preflight
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  next();
});

// ---- Seguridad y performance ----
app.use(helmet());
app.use(compression());

// ---- Body parsers ----
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ---- Logging ----
app.use(
  process.env.NODE_ENV === "development" ? morgan("dev") : morgan("combined")
);

// ---- Rate limiting ----
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  message: "Too many requests from this IP, please try again later.",
});
app.use("/api/", limiter);

// ---- Health check ----
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy",
    timestamp: new Date().toISOString(),
  });
});

// ---- API routes ----
app.use("/api/users", userRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/appointments/notes", appointmentNoteRoutes);
app.use("/api/services", serviceRoutes);

// ---- 404 ----
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// ---- Error handler ----
app.use(errorHandler);

// ---- Start server ----
const PORT = process.env.PORT || 8080; // Usa el puerto de Railway o 8080 localmente

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔒 Helmet enabled`);
  console.log(`⚡ Compression enabled`);

  if (process.env.REMINDER_CRON_ENABLED === "true") {
    startReminderCron();
    console.log(`🔔 Reminder cron job started (daily at 9 AM, Venezuela time)`);
  } else {
    console.log(`⏸️ Reminder cron job disabled`);
  }
});

export default app;
