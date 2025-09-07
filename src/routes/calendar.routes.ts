import { Router } from "express";
import { requireApiKey } from "../middleware/apiKey";

import { listServices, upsertService, updateService, getServicePrice } from "../controller/service.controller";
import { getBusinessHours, upsertBusinessHours } from "../controller/businessHours.controller";
import { listHolidays, addHoliday, removeHoliday } from "../controller/holidays.controller";
import { listSpecialists } from "../controller/specialist.controller";
import {
  listAppointments,
  createAppointment,
  rescheduleAppointment,
  cancelAppointment,
  getAvailability,
} from "../controller/appointment.controller";

const r = Router();
r.use(requireApiKey); // protege todo el calendario (opcional)

// Servicios (catálogo / precio)
r.get("/services", listServices);
r.post("/services", upsertService);          // admin RLS
r.patch("/services/:id", updateService);     // admin RLS
r.get("/services/:id/price", getServicePrice);

// Especialistas
r.get("/specialists", listSpecialists);

// Horario laboral
r.get("/business-hours", getBusinessHours);  // ?specialistId=<uuid>|(ausente => global)
r.put("/business-hours", upsertBusinessHours); // body: { specialist_id: <uuid|null>, entries: BHEntry[] }

// Festivos/bloqueos
r.get("/holidays", listHolidays);            // ?from=YYYY-MM-DD&to=YYYY-MM-DD&specialistId=<uuid|null>
r.post("/holidays", addHoliday);             // body: { day, specialist_id?, reason? }
r.delete("/holidays/:id", removeHoliday);

// Citas
r.get("/appointments", listAppointments);    // ?scope=mine|tech|all&from&to&userId
r.post("/appointments", createAppointment);
r.patch("/appointments/:id/reschedule", rescheduleAppointment);
r.patch("/appointments/:id/cancel", cancelAppointment);

// Disponibilidad (hora de cita)
r.get("/availability", getAvailability);     // ?date=YYYY-MM-DD&specialistId&serviceId&step=15

export default r;
