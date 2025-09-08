import routes from "./routes";
import express from "express";
import cors, { type CorsOptions } from "cors";
import { env } from "./config/env";
import { requestLogger } from "./middleware/requestLogger";
import { errorHandler, notFound } from "./middleware/error";
// import { routes } from "./routes";
// import { requestLogger } from "./middleware/requestlogger";
// import { notFound, errorHandler } from "./middleware/error";

export const app = express();

/* ===== CORS ===== */
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS ??
  "https://frontend-unimas-production.up.railway.app,http://localhost:5173")
  .split(",")
  .map(s => s.trim())
  .filter(Boolean);

const corsOptions: CorsOptions = {
  origin(origin, cb) {
    // permite Postman/curl/SSR (sin header Origin)
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    console.warn("[CORS] Origin bloqueado:", origin); // útil para logs en Railway
    return cb(new Error("CORS_NOT_ALLOWED"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "api-key", "X-Requested-With"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
// 👇 MUY IMPORTANTE para que responda preflight en TODAS las rutas
app.options("*", cors(corsOptions));

/* ===== Middlewares habituales ===== */
app.use(express.json());
app.use(requestLogger);

/* Opcional: healthcheck */
app.get("/health", (_req, res) => res.status(200).send("ok"));

/* ===== Rutas ===== */
app.use("/", routes);
app.use(notFound);
app.use(errorHandler);
