// src/controllers/auth.controller.ts
import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { loginWithPasswordSvc } from "../services/auth.service";
import { supabase } from "../services/supabase.client";
import { CreateUserInput, createUserSvc } from "../services/user.service";

type LoginOut = {
  user?: { id: string; email?: string } | null;
  access_token?: string;
  refresh_token?: string;
};

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res
      .status(400)
      .json({ ok: false, error: "email/password requeridos" });
  }

  const out = (await loginWithPasswordSvc(
    String(email),
    String(password)
  )) as LoginOut;

  const userId = out?.user?.id;
  if (!userId) {
    return res.status(401).json({ ok: false, error: "Credenciales inválidas" });
  }

  // Verificación de suspensión (si la columna existe)
  const profResp = await supabase
    .from("profiles")
    .select("suspended_until")
    .eq("id", userId)
    .single();

  if (profResp.error) {
    // si la columna aún no existe, no bloqueamos el login; log y seguimos
    if (!/suspended_until/.test(profResp.error.message)) {
      return res.status(500).json({ ok: false, error: profResp.error.message });
    }
  } else {
    const until = profResp.data?.suspended_until
      ? new Date(profResp.data.suspended_until)
      : null;
    if (until && until.getTime() > Date.now()) {
      return res.status(403).json({
        ok: false,
        code: "SUSPENDED",
        error: "Tu cuenta está suspendida. Inténtalo el próximo mes.",
        suspended_until: profResp.data!.suspended_until,
      });
    }
  }

  return res.json({ ok: true, ...out });
});

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const payload = CreateUserInput.parse(req.body);
  const user = await createUserSvc(payload);
  res.json({ ok: true, user });
});