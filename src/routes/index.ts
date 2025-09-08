import { Router } from "express";
import userRoutes from "./user.routes";
import healthRoutes from "./health.routes";
import authRoutes from "./auth.routes";
import calendarRoutes from "./calendar.routes";
import adminRoutes from "./admin.routes";
import { requireAuth } from "../middleware/requireAuth";
import servicesRoutes from "./services.route";
import { requireNotSuspended } from "../middleware/requireNotSuspended";
import techRoutes from "./tech.routes";

const r = Router();

r.use("/health", healthRoutes); // libre para probes
r.use("/auth", authRoutes);     // login

r.use(requireAuth, requireNotSuspended);
r.use("/services", servicesRoutes);  // NEW
r.use("/tech", techRoutes);
r.use("/admin", adminRoutes); // <— IMPORTANTE: monta /admin tras el guard
r.use("/users", userRoutes);
r.use("/calendar", calendarRoutes)

export default r;
