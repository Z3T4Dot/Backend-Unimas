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

// ---- CORS configuration (DEBE ir primero) ----
// ✅ FIX CORS para Railway y frontend en producción
/* ===== CORS (whitelist robusto con patrones) ===== */
const ORIGIN_PATTERNS: (string | RegExp)[] = [
  /^https?:\/\/localhost(:\d+)?$/,                 // web local
  /^https:\/\/unimas.*\.up\.railway\.app$/, // cualquier env de tu frontend en Railway
  "capacitor://localhost",                         // Capacitor iOS/Android
  "ionic://localhost",                             // Ionic
];

function originAllowed(origin?: string | undefined) {
  if (!origin) return true; // permite Postman/curl/SSR (sin Origin)
  return ORIGIN_PATTERNS.some((p) =>
    typeof p === "string" ? p === origin : p.test(origin)
  );
}

const corsOptions: CorsOptions = {
  origin(origin, cb) {
    if (originAllowed(origin)) return cb(null, true);
    cb(new Error("CORS_NOT_ALLOWED"));
  },
  credentials: true, // si usas cookies; si sólo usas Bearer puedes poner false
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"], // explícito para webviews/proxies
  optionsSuccessStatus: 204,
  maxAge: 86400, // cache preflight 24h
};

// Aplica CORS antes que todo
app.use(cors(corsOptions));
// IMPORTANTÍSIMO: responder preflight global
app.options("*", cors(corsOptions));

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
