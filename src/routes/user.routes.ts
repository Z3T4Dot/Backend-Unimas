import { Router } from "express";
import { createUser, updateUser, listUsers } from "../controller/user.controller";
import { requireApiKey } from "../middleware/apiKey";
import { setServiceImage } from "../controller/service.controller";

const r = Router();
r.use(requireApiKey);           // protege todas las rutas de usuarios (opcional)

r.post("/", createUser);       // POST /users
r.patch("/:id", updateUser);   // PATCH /users/:id
r.get("/", listUsers);         // GET /users
r.patch("/:id/image", setServiceImage);        // NEW

export default r;
