"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const service_controller_1 = require("../controller/service.controller");
const businessHours_controller_1 = require("../controller/businessHours.controller");
const holidays_controller_1 = require("../controller/holidays.controller");
const specialist_controller_1 = require("../controller/specialist.controller");
const appointment_controller_1 = require("../controller/appointment.controller");
const r = (0, express_1.Router)();
// Servicios (catálogo / precio)
r.get("/services", service_controller_1.listServices);
r.post("/services", service_controller_1.upsertService); // admin RLS
r.patch("/services/:id", service_controller_1.updateService); // admin RLS
r.get("/services/:id/price", service_controller_1.getServicePrice);
// Especialistas
r.get("/specialists", specialist_controller_1.listSpecialists); // ya lo tienes
r.get("/services/by-specialist", service_controller_1.listServicesBySpecialist);
// Horario laboral
r.get("/business-hours", businessHours_controller_1.getBusinessHours); // ?specialistId=<uuid>|(ausente => global)
r.put("/business-hours", businessHours_controller_1.upsertBusinessHours); // body: { specialist_id: <uuid|null>, entries: BHEntry[] }
// Festivos/bloqueos
r.get("/holidays", holidays_controller_1.listHolidays); // ?from=YYYY-MM-DD&to=YYYY-MM-DD&specialistId=<uuid|null>
r.post("/holidays", holidays_controller_1.addHoliday); // body: { day, specialist_id?, reason? }
r.delete("/holidays/:id", holidays_controller_1.removeHoliday);
// Citas
r.get("/appointments", appointment_controller_1.listMyAppointments); // ?scope=mine|tech|all&from&to&userId
r.post("/appointments", appointment_controller_1.createAppointment);
r.patch("/appointments/:id/reschedule", appointment_controller_1.rescheduleAppointment);
r.patch("/appointments/:id/cancel", appointment_controller_1.cancelAppointment);
// Disponibilidad (hora de cita)
r.get("/availability", appointment_controller_1.getAvailability); // ?date=YYYY-MM-DD&specialistId&serviceId&step=15
exports.default = r;
//# sourceMappingURL=calendar.routes.js.map