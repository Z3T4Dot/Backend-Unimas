"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/health.routes.ts
const express_1 = require("express");
const health_controller_1 = require("../controller/health.controller");
const apiKey_1 = require("../middleware/apiKey"); // ← named import correcto
const r = (0, express_1.Router)();
// Si quieres proteger este endpoint:
r.use(apiKey_1.requireApiKey);
r.get("/", health_controller_1.health);
r.get("/external", health_controller_1.healthExternal);
exports.default = r;
//# sourceMappingURL=health.routes.js.map