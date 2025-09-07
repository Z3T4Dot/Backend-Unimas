import type { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { createUserSvc, listUsersSvc, updateUserSvc, CreateUserInput, UpdateUserInput } from "../services/user.service";

export const createUser = asyncHandler(async (req: Request, res: Response) => {
  const payload = CreateUserInput.parse(req.body);
  const user = await createUserSvc(payload);
  res.json({ ok: true, user });
});

export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id;
  if (!id) return res.status(400).json({ ok: false, error: "Missing :id" });
  const payload = UpdateUserInput.parse(req.body);
  const out = await updateUserSvc(id, payload);
  res.json({ ok: true, ...out });
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const perPage = Math.min(Number(req.query.perPage ?? 100), 1000);
  const users = await listUsersSvc(page, perPage);
  res.json({ ok: true, page, perPage, total: users.length, users });
});
