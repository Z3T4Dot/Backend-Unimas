import { Router } from "express";
import { login } from "../controller/auth.controller";

const r = Router();
r.post("/login", login);        // POST /auth/login  {email, password}
export default r;
