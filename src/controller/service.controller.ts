import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getServicePriceSvc, listServicesSvc, upsertServiceSvc, updateServiceSvc } from "../services/serviceCatalog.service";
import { listServicesBySpecialistSvc } from "../services/service.service";
import { supabase } from "../services/supabase.client";

export const listServices = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ ok: true, data: await listServicesSvc() });
});
export const upsertService = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await upsertServiceSvc(req.body) });
});
export const updateService = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, data: await updateServiceSvc(req.params.id, req.body) });
});
export const getServicePrice = asyncHandler(async (req: Request, res: Response) => {
  res.json({ ok: true, price: await getServicePriceSvc(req.params.id) });
});

export const listServicesBySpecialist = asyncHandler(async (req: Request, res: Response) => {
  const specialistId = String(req.query.specialistId || "");
  if (!specialistId) return res.status(400).json({ ok: false, error: "specialistId requerido" });
  const data = await listServicesBySpecialistSvc(specialistId);
  res.json({ ok: true, data });
});

export const setServiceImage = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id;
  const { image_url } = req.body;
  if (!image_url) return res.status(400).json({ ok:false, error:"image_url requerido" });

  const { error } = await supabase.from("services")
    .update({ image_url }).eq("id", id);
  if (error) return res.status(400).json({ ok:false, error:error.message });
  res.json({ ok:true });
});