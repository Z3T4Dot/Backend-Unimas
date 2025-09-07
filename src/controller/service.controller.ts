import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { getServicePriceSvc, listServicesSvc, upsertServiceSvc, updateServiceSvc } from "../services/serviceCatalog.service";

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
