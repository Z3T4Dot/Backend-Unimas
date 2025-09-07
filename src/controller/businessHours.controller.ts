import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getBusinessHoursSvc, upsertBusinessHoursSvc } from "../services/businessHours.service";

export const getBusinessHours = asyncHandler(async (req: Request, res: Response) => {
  const specialistId = (req.query.specialistId as string) ?? null;
  res.json({ ok: true, data: await getBusinessHoursSvc(specialistId) });
});

export const upsertBusinessHours = asyncHandler(async (req: Request, res: Response) => {
  const specialistId = (req.body?.specialist_id as string) ?? null;
  const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
  res.json({ ok: true, data: await upsertBusinessHoursSvc(specialistId, entries) });
});
