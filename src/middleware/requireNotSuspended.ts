// src/middlewares/requireNotSuspended.ts
import type { Request, Response, NextFunction } from "express";
import { supabase } from "../services/supabase.client";

export async function requireNotSuspended(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const userId = (req as any).auth?.user?.id;
  if (!userId) return res.status(401).json({ ok: false, error: "No auth" });

  const { data, error } = await supabase
    .from("profiles")
    .select("suspended_until")
    .eq("id", userId)
    .single();
  if (error) return res.status(500).json({ ok: false, error: error.message });

  if (
    data?.suspended_until &&
    new Date(data.suspended_until).getTime() > Date.now()
  ) {
    return res.status(403).json({
      ok: false,
      code: "SUSPENDED",
      error: "Tu cuenta está suspendida temporalmente.",
      suspended_until: data.suspended_until,
    });
  }
  next();
}
