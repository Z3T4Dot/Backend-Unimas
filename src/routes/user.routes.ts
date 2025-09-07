import { Router } from "express";
import { createUser, updateUser, listUsers } from "../controller/user.controller";
import { requireApiKey } from "../middleware/apiKey";

const r = Router();
r.use(requireApiKey);           // protege todas las rutas de usuarios (opcional)

r.post("/", createUser);       // POST /users
r.patch("/:id", updateUser);   // PATCH /users/:id
r.get("/", listUsers);         // GET /users

export default r;
