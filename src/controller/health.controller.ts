import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { env } from "../config/env";
import { checkExternalApi } from "../services/health.service";

export const health = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// GET /health/external  (opcional: ?url=https://...)
export const healthExternal = asyncHandler(async (req: Request, res: Response) => {
  const url = (req.query.url as string) || env.EXTERNAL_API_URL;
  const status = await checkExternalApi(url);
  res.json({ ok: true, ...status });
});
