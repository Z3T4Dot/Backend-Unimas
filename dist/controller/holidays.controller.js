"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.removeHoliday = exports.addHoliday = exports.listHolidays = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const holidays_service_1 = require("../services/holidays.service");
exports.listHolidays = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { from, to, specialistId } = req.query;
    res.json({ ok: true, data: await (0, holidays_service_1.listHolidaysSvc)({ from, to, specialistId: specialistId ?? undefined }) });
});
exports.addHoliday = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ ok: true, data: await (0, holidays_service_1.addHolidaySvc)(req.body) });
});
exports.removeHoliday = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    res.json({ ok: true, data: await (0, holidays_service_1.removeHolidaySvc)(Number(req.params.id)) });
});
//# sourceMappingURL=holidays.controller.js.map