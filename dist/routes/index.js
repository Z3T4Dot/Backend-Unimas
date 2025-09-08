"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_routes_1 = __importDefault(require("./user.routes"));
const health_routes_1 = __importDefault(require("./health.routes"));
const auth_routes_1 = __importDefault(require("./auth.routes"));
const calendar_routes_1 = __importDefault(require("./calendar.routes"));
const admin_routes_1 = __importDefault(require("./admin.routes"));
const requireAuth_1 = require("../middleware/requireAuth");
const services_route_1 = __importDefault(require("./services.route"));
const requireNotSuspended_1 = require("../middleware/requireNotSuspended");
const tech_routes_1 = __importDefault(require("./tech.routes"));
const r = (0, express_1.Router)();
r.use("/health", health_routes_1.default); // libre para probes
r.use("/auth", auth_routes_1.default); // login
r.use(requireAuth_1.requireAuth, requireNotSuspended_1.requireNotSuspended);
r.use("/services", services_route_1.default); // NEW
r.use("/tech", tech_routes_1.default);
r.use("/admin", admin_routes_1.default); // <— IMPORTANTE: monta /admin tras el guard
r.use("/users", user_routes_1.default);
r.use("/calendar", calendar_routes_1.default);
exports.default = r;
//# sourceMappingURL=index.js.map