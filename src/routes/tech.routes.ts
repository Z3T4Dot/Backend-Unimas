import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { requireNotSuspended } from "../middleware/requireNotSuspended";
import { requireRole } from "../middleware/requireRole";
import {
  techListAppointments,
  techConfirmAppointment,
  techCancelAppointment,
  techListClients,
  techListFiles,
  techCreateFile,
  techUpdateFile,
} from "../controller/tech.controller";

const r = Router();

r.use(requireAuth, requireNotSuspended, requireRole(["tecnico","admin"]));

r.get("/appointments", techListAppointments);                // ?date=YYYY-MM-DD | ?range=today|next&days=7
r.patch("/appointments/:id/confirm", techConfirmAppointment);
r.patch("/appointments/:id/cancel",  techCancelAppointment);

r.get("/clients", techListClients);                          // histórico de clientes

r.get("/files", techListFiles);                              // ?client_id=...
r.post("/files", techCreateFile);
r.patch("/files/:id", techUpdateFile);

export default r;
