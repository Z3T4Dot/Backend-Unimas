"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSpecialists = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const specialist_service_1 = require("../services/specialist.service");
exports.listSpecialists = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    res.json({ ok: true, data: await (0, specialist_service_1.listSpecialistsSvc)() });
});
//# sourceMappingURL=specialist.controller.js.map