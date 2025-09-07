import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
  cancelAppointmentSvc,
  createAppointmentSvc,
  getAvailabilitySvc,
  listAppointmentsSvc,
  rescheduleAppointmentSvc,
} from "../services/appointment.service";

export const listAppointments = asyncHandler(async (req: Request, res: Response) => {
  const { scope, from, to, userId } = req.query as any;
  res.json({ ok: true, data: await listAppointmentsSvc({ scope, from, to, userId }) });
});

export const createAppointment = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await createAppointmentSvc(req.body) });
});

export const rescheduleAppointment = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await rescheduleAppointmentSvc({ id: req.params.id, new_starts_at: req.body.new_starts_at }) });
});

export const cancelAppointment = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await cancelAppointmentSvc(req.params.id) });
});

export const getAvailability = asyncHandler(async (req: Request, res: Response) => {
  const { date, specialistId, serviceId, step } = req.query as any;
  res.json({ ok: true, slots: await getAvailabilitySvc({ date, specialistId, serviceId, step: step ? Number(step) : undefined }) });
});
