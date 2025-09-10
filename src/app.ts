import routes from "./routes";
import express from "express";
import cors, { type CorsOptions } from "cors";
import { errorHandler, notFound } from "./middleware/error";

export const app = express();

/* ===== CORS (whitelist) ===== */
const ALLOWED_ORIGINS = [
  "http://localhost:5173",        // tu web local
  "https://frontend-unimas-production.up.railway.app", // tu web prod (ajústalo)
  "capacitor://localhost",        // iOS/Android con Capacitor
  "ionic://localhost",            // Ionic
  "http://localhost"              // Android WebView a veces se reporta así
];

const corsOptions: CorsOptions = {
  origin(origin, cb) {
    // Permite Postman/curl/SSR (sin Origin)
    if (!origin) return cb(null, true);
    const ok = ALLOWED_ORIGINS.includes(origin);
    if (!ok) {
      console.warn("[CORS] Origin bloqueado:", origin);
      return cb(new Error("CORS_NOT_ALLOWED"));
    }
    return cb(null, true);
  },
  credentials: true, // si usas cookies; si sólo usas Bearer puedes poner false
  // No fijamos "allowedHeaders": si lo omites, 'cors' refleja los
  // Access-Control-Request-Headers del navegador (evita mismatches).
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  optionsSuccessStatus: 204,
};

// Aplica CORS antes que todo
app.use((req, _res, next) => {
  // útil para ver en logs de Railway cuál Origin llega
  if (req.headers.origin) console.log("[CORS] Origin:", req.headers.origin);
  next();
});
app.use(cors(corsOptions));
// MUY IMPORTANTE: manejar preflight global
app.options("*", cors(corsOptions));

/* ===== Middlewares habituales ===== */
app.use(express.json());

// opcional: healthcheck
app.get("/health", (_req, res) => res.status(200).send("ok"));

/* ===== Rutas ===== */
app.use("/", routes);
app.use(notFound);
app.use(errorHandler);
