// src/routes/services.routes.ts  // NEW
import { Router } from "express";
import { setServiceImage } from "../controller/service.controller";

const r = Router();
r.patch("/:id/image", setServiceImage);        // NEW
export default r;