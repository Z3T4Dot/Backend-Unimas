"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// src/routes/services.routes.ts  // NEW
const express_1 = require("express");
const service_controller_1 = require("../controller/service.controller");
const r = (0, express_1.Router)();
r.patch("/:id/image", service_controller_1.setServiceImage); // NEW
exports.default = r;
//# sourceMappingURL=services.route.js.map