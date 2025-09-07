import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { addHolidaySvc, listHolidaysSvc, removeHolidaySvc } from "../services/holidays.service";

export const listHolidays = asyncHandler(async (req: Request, res: Response) => {
  const { from, to, specialistId } = req.query as any;
  res.json({ ok: true, data: await listHolidaysSvc({ from, to, specialistId: specialistId ?? undefined }) });
});

export const addHoliday = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await addHolidaySvc(req.body) });
});

export const removeHoliday = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await removeHolidaySvc(Number(req.params.id)) });
});
