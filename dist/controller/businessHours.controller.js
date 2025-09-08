"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertBusinessHours = exports.getBusinessHours = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const businessHours_service_1 = require("../services/businessHours.service");
exports.getBusinessHours = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specialistId = req.query.specialistId ?? null;
    res.json({ ok: true, data: await (0, businessHours_service_1.getBusinessHoursSvc)(specialistId) });
});
exports.upsertBusinessHours = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specialistId = req.body?.specialist_id ?? null;
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    res.json({ ok: true, data: await (0, businessHours_service_1.upsertBusinessHoursSvc)(specialistId, entries) });
});
//# sourceMappingURL=businessHours.controller.js.map