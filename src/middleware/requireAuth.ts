// src/middlewares/requireAuth.ts
import type { Request, Response, NextFunction } from "express";
import { supabase } from "../services/supabase.client";

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const auth = (req.headers["authorization"] || "") as string;
  if (!auth.startsWith("Bearer ")) {
    return res.status(401).json({ ok: false, error: "No auth" });
  }
  const token = auth.slice(7).trim();
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ ok: false, error: "Invalid token" });
    }
    (req as any).auth = { user: { id: data.user.id, email: data.user.email } };
    return next();
  } catch (e: any) {
    return res.status(401).json({ ok: false, error: "Invalid auth" });
  }
}
