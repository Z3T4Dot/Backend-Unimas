import { Router } from "express";
import userRoutes from "./user.routes";
import healthRoutes from "./health.routes";
import authRoutes from "./auth.routes";
import { requireAuth } from "../middleware/requireAuth";

const r = Router();

r.use("/health", healthRoutes); // libre para probes
r.use("/auth", authRoutes);     // login

r.use(requireAuth);
r.use("/health", healthRoutes);
r.use("/users", userRoutes);

export default r;
