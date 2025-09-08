"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const requireRole_1 = require("../middleware/requireRole");
const admin_controller_1 = require("../controller/admin.controller");
const r = (0, express_1.Router)();
// Todo este router requiere rol admin
r.use((0, requireRole_1.requireRole)(["admin"]));
// Users
r.get("/users", admin_controller_1.listUsersCtrl);
r.patch("/users/:id/role", admin_controller_1.updateUserRoleCtrl);
// Services
r.get("/reports/daily", admin_controller_1.dailyReportCtrl);
r.get("/schedules", admin_controller_1.dailySchedulesCtrl);
r.get("/services", admin_controller_1.listServicesCtrl);
r.post("/services", admin_controller_1.createServiceCtrl);
r.patch("/services/:id", admin_controller_1.updateServiceCtrl);
r.delete("/services/:id", admin_controller_1.deleteServiceCtrl);
r.get("/services/:serviceId/subtypes", admin_controller_1.listSubtypesAdmin);
r.post("/services/:serviceId/subtypes", admin_controller_1.upsertSubtypesAdmin); // bulk upsert
r.delete("/services/:serviceId/subtypes/:subtypeId", admin_controller_1.deleteSubtypeAdmin);
/**
 * PUT: reemplaza el horario semanal completo del técnico.
 * body: { items: [{ weekday:number, start:string 'HH:MM', end:string 'HH:MM' }, ...] }
 */
r.get("/working-hours/:techId", (0, requireRole_1.requireRole)(["admin"]), admin_controller_1.getWorkingHoursAdmin);
r.put("/working-hours/:techId", (0, requireRole_1.requireRole)(["admin"]), admin_controller_1.saveWorkingHoursAdmin);
exports.default = r;
//# sourceMappingURL=admin.routes.js.map