import routes from "./routes";
import express from "express";
import cors, { type CorsOptions } from "cors";
import { errorHandler, notFound } from "./middleware/error";

export const app = express();

/* ===== CORS (whitelist robusto con patrones) ===== */
const ORIGIN_PATTERNS: (string | RegExp)[] = [
  /^https?:\/\/localhost(:\d+)?$/,                 // web local
  /^https:\/\/frontend-unimas.*\.up\.railway\.app$/, // cualquier env de tu frontend en Railway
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
    console.warn("[CORS] Origin bloqueado:", origin);
    cb(new Error("CORS_NOT_ALLOWED"));
  },
  credentials: true, // si usas cookies; si sólo usas Bearer puedes poner false
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"], // explícito para webviews/proxies
  optionsSuccessStatus: 204,
  maxAge: 86400, // cache preflight 24h
};

// Log para inspección en Railway
app.use((req, _res, next) => {
  if (req.headers.origin) console.log("[CORS] Origin:", req.headers.origin);
  next();
});

// Aplica CORS antes que todo
app.use(cors(corsOptions));
// IMPORTANTÍSIMO: responder preflight global
app.options("*", cors(corsOptions));

/* ===== Middlewares habituales ===== */
app.use(express.json());

// Healthcheck (útil para warm-up)
app.get("/health", (_req, res) => res.status(200).send("ok"));

/* ===== Rutas ===== */
app.use("/", routes);
app.use(notFound);
app.use(errorHandler);
