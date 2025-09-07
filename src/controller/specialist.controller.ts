import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { listSpecialistsSvc } from "../services/specialist.service";

export const listSpecialists = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await listSpecialistsSvc() });
});
