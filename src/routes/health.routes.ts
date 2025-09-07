// src/routes/health.routes.ts
import { Router } from "express";
import { health, healthExternal } from "../controller/health.controller";
import { requireApiKey } from "../middleware/apiKey";  // ← named import correcto

const r = Router();
// Si quieres proteger este endpoint:
r.use(requireApiKey);

r.get("/", health);
r.get("/external", healthExternal);

export default r;
