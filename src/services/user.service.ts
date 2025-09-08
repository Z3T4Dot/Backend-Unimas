// src/services/calendar.service.ts

import { z } from "zod";
import { supabase } from "./supabase.client";

export const RoleSchema = z.enum(["admin", "manager", "user", "tecnico", "cliente"]);

export const CreateUserInput = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: RoleSchema.default("user"),
  display_name: z.string().min(1).max(80).optional(),
  avatar_url: z.string().url().optional(),   // ← nuevo
});
export const UpdateUserInput = z.object({
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  role: RoleSchema.optional(),
  display_name: z.string().min(1).max(80).optional(),
  avatar_url: z.string().url().optional(),   // ← nuevo
});


export type CreateUserDTO = z.infer<typeof CreateUserInput>;
export type UpdateUserDTO = z.infer<typeof UpdateUserInput>;

export async function createUserSvc(input: CreateUserDTO) {
  const { email, password, role = "cliente", display_name } = CreateUserInput.parse(input);

  // 1) Crea el usuario en auth (admin)
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name },
  });
  if (error || !data?.user) throw new Error(error?.message || "createUser failed");

  const userId = data.user.id;

  const { error: upErr } = await supabase
    .from("profiles")
    .upsert(
      { id: userId, role, display_name: display_name ?? null },
      { onConflict: "id" }
    );

  if (upErr) throw new Error(upErr.message);

  return { id: userId, email, role, display_name: display_name ?? null };
}


export async function updateUserSvc(userId: string, input: UpdateUserDTO) {
  const payload = UpdateUserInput.parse(input);

  if (payload.email || payload.password || payload.display_name) {
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      email: payload.email,
      password: payload.password,
      user_metadata: payload.display_name ? { display_name: payload.display_name } : undefined,
    });
    if (error) throw new Error(error.message);
  }

  if (payload.role !== undefined || payload.display_name !== undefined) {
    const { error } = await supabase
      .from("profiles")
      .update({ role: payload.role, display_name: payload.display_name })
      .eq("id", userId);
    if (error) throw new Error(error.message);
  }
  return { id: userId };
}

export async function listUsersSvc(page = 1, perPage = 100) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
  if (error) throw new Error(error.message);
  const users = data?.users ?? [];
  const ids = users.map((u) => u.id);

  const rolesById: Record<string, { role: string | null; display_name: string | null }> = {};
  if (ids.length) {
    const r = await supabase.from("profiles").select("id, role, display_name").in("id", ids);
    if (r.error) throw new Error(r.error.message);
    r.data?.forEach((p) => (rolesById[p.id] = { role: (p as any).role, display_name: (p as any).display_name }));
  }

  return users.map((u) => ({
    id: u.id,
    email: u.email,
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at,
    role: rolesById[u.id]?.role ?? null,
    display_name: rolesById[u.id]?.display_name ?? null,
  }));
}
