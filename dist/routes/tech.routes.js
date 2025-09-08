"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const requireAuth_1 = require("../middleware/requireAuth");
const requireNotSuspended_1 = require("../middleware/requireNotSuspended");
const requireRole_1 = require("../middleware/requireRole");
const tech_controller_1 = require("../controller/tech.controller");
const r = (0, express_1.Router)();
r.use(requireAuth_1.requireAuth, requireNotSuspended_1.requireNotSuspended, (0, requireRole_1.requireRole)(["tecnico", "admin"]));
r.get("/appointments", tech_controller_1.techListAppointments); // ?date=YYYY-MM-DD | ?range=today|next&days=7
r.patch("/appointments/:id/confirm", tech_controller_1.techConfirmAppointment);
r.patch("/appointments/:id/cancel", tech_controller_1.techCancelAppointment);
r.get("/clients", tech_controller_1.techListClients); // histórico de clientes
r.get("/files", tech_controller_1.techListFiles); // ?client_id=...
r.post("/files", tech_controller_1.techCreateFile);
r.patch("/files/:id", tech_controller_1.techUpdateFile);
exports.default = r;
//# sourceMappingURL=tech.routes.js.map