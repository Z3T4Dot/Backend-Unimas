// src/middleware/apiKey.ts
import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env";

export function requireApiKey(req: Request, res: Response, next: NextFunction) {
  if (!env.API_KEY) return next();
  const key = req.header("api-key");
  if (key !== env.API_KEY)
    return res.status(401).json({ ok: false, message: "API key inválida" });
  next();
}
