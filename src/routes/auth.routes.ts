import { Router } from "express";
import { login } from "../controller/auth.controller";
import { requireAuth } from "../middleware/requireAuth";
import { createUser } from "../controller/user.controller";

const r = Router();
r.post("/login", login); // POST /auth/login  {email, password}
r.post("/register", createUser); // POST /auth/register  {email, password}

r.get("/me", requireAuth, async (req, res) => {
  const { supabase } = await import("../services/supabase.client");
  const userId = (req as any).auth.user.id;
  const email = (req as any).auth.user.email;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .eq("id", userId)
    .single();
  if (error) return res.status(400).json({ ok: false, error: error.message });
  res.json({
    ok: true,
    user: { id: userId, email, name: data.display_name, role: data.role },
  });
});
export default r;
