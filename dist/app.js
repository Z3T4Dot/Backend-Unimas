"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const routes_1 = __importDefault(require("./routes"));
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const error_1 = require("./middleware/error");
exports.app = (0, express_1.default)();
/* ===== CORS (whitelist) ===== */
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS ??
    "https://frontend-unimas-production.up.railway.app,http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
const corsOptions = {
    origin(origin, cb) {
        // Permite Postman/curl/SSR (sin Origin)
        if (!origin)
            return cb(null, true);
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
exports.app.use((req, _res, next) => {
    // útil para ver en logs de Railway cuál Origin llega
    if (req.headers.origin)
        console.log("[CORS] Origin:", req.headers.origin);
    next();
});
exports.app.use((0, cors_1.default)(corsOptions));
// MUY IMPORTANTE: manejar preflight global
exports.app.options("*", (0, cors_1.default)(corsOptions));
/* ===== Middlewares habituales ===== */
exports.app.use(express_1.default.json());
// opcional: healthcheck
exports.app.get("/health", (_req, res) => res.status(200).send("ok"));
/* ===== Rutas ===== */
exports.app.use("/", routes_1.default);
exports.app.use(error_1.notFound);
exports.app.use(error_1.errorHandler);
//# sourceMappingURL=app.js.map