"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setServiceImage = exports.listServicesBySpecialist = exports.getServicePrice = exports.updateService = exports.upsertService = exports.listServices = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const serviceCatalog_service_1 = require("../services/serviceCatalog.service");
const service_service_1 = require("../services/service.service");
const supabase_client_1 = require("../services/supabase.client");
exports.listServices = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    res.json({ ok: true, data: await (0, serviceCatalog_service_1.listServicesSvc)() });
});
exports.upsertService = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ ok: true, data: await (0, serviceCatalog_service_1.upsertServiceSvc)(req.body) });
});
exports.updateService = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ ok: true, data: await (0, serviceCatalog_service_1.updateServiceSvc)(req.params.id, req.body) });
});
exports.getServicePrice = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ ok: true, price: await (0, serviceCatalog_service_1.getServicePriceSvc)(req.params.id) });
});
exports.listServicesBySpecialist = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specialistId = String(req.query.specialistId || "");
    if (!specialistId)
        return res.status(400).json({ ok: false, error: "specialistId requerido" });
    const data = await (0, service_service_1.listServicesBySpecialistSvc)(specialistId);
    res.json({ ok: true, data });
});
exports.setServiceImage = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const id = req.params.id;
    const { image_url } = req.body;
    if (!image_url)
        return res.status(400).json({ ok: false, error: "image_url requerido" });
    const { error } = await supabase_client_1.supabase.from("services")
        .update({ image_url }).eq("id", id);
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    res.json({ ok: true });
});
//# sourceMappingURL=service.controller.js.map