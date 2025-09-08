"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthExternal = exports.health = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const env_1 = require("../config/env");
const health_service_1 = require("../services/health.service");
exports.health = (0, asyncHandler_1.asyncHandler)(async (_req, res) => {
    res.json({ ok: true, ts: new Date().toISOString() });
});
// GET /health/external  (opcional: ?url=https://...)
exports.healthExternal = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const url = req.query.url || env_1.env.EXTERNAL_API_URL;
    const status = await (0, health_service_1.checkExternalApi)(url);
    res.json({ ok: true, ...status });
});
//# sourceMappingURL=health.controller.js.map