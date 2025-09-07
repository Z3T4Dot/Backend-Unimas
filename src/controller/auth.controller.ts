import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { loginWithPasswordSvc } from "../services/auth.service";

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (!email || !password)
    return res
      .status(400)
      .json({ ok: false, error: "email/password requeridos" });
  const out = await loginWithPasswordSvc(String(email), String(password));
  res.json({ ok: true, ...out });
});
