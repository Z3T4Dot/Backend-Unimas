import express from "express";
import cors from "cors";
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

// ---- CORS configuration (DEBE ir primero) ----
// ✅ FIX CORS para Railway y frontend en producción
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(o => o.trim())
  : [];

app.use((req, res, next) => {
  const origin = req.headers.origin;

  // Permitir solo orígenes válidos
  if (origin && allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }

  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header(
    'Access-Control-Allow-Headers',
    'Origin, X-Requested-With, Content-Type, Accept, Authorization'
  );

  // 👉 Si es preflight (OPTIONS), responder inmediatamente
  if (req.method === 'OPTIONS') {
    return res.status(200).send('OK');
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
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Allowed origins: ${allowedOrigins.join(", ")}`);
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
