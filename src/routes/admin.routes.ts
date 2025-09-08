import { Router } from "express";
import { requireRole } from "../middleware/requireRole";
import {
  listUsersCtrl,
  updateUserRoleCtrl,
  listServicesCtrl,
  createServiceCtrl,
  updateServiceCtrl,
  deleteServiceCtrl,
  dailyReportCtrl,
  dailySchedulesCtrl,
  listSubtypesAdmin,
  upsertSubtypesAdmin,
  deleteSubtypeAdmin,
} from "../controller/admin.controller";

const r = Router();

// Todo este router requiere rol admin
r.use(requireRole(["admin"]));

// Users
r.get("/users", listUsersCtrl);
r.patch("/users/:id/role", updateUserRoleCtrl);

// Services

r.get("/reports/daily", dailyReportCtrl);
r.get("/schedules", dailySchedulesCtrl);
r.get("/services", listServicesCtrl);
r.post("/services", createServiceCtrl);
r.patch("/services/:id", updateServiceCtrl);
r.delete("/services/:id", deleteServiceCtrl);

r.get("/services/:serviceId/subtypes", listSubtypesAdmin);
r.post("/services/:serviceId/subtypes", upsertSubtypesAdmin); // bulk upsert
r.delete("/services/:serviceId/subtypes/:subtypeId", deleteSubtypeAdmin);

export default r;
