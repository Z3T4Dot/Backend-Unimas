import type { Request, Response, NextFunction } from "express";
import { supabase } from "../services/supabase.client";

export function requireRole(roles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const userId = (req as any)?.auth?.user?.id;
    if (!userId) return res.status(401).json({ ok: false, error: "No auth" });

    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .single();

    if (error) return res.status(500).json({ ok: false, error: error.message });
    if (!data || !roles.includes(data.role))
      return res.status(403).json({ ok: false, error: "Forbidden" });

    next();
  };
}
