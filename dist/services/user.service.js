"use strict";
// src/services/calendar.service.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateUserInput = exports.CreateUserInput = exports.RoleSchema = void 0;
exports.createUserSvc = createUserSvc;
exports.updateUserSvc = updateUserSvc;
exports.listUsersSvc = listUsersSvc;
const zod_1 = require("zod");
const supabase_client_1 = require("./supabase.client");
exports.RoleSchema = zod_1.z.enum(["admin", "manager", "user", "tecnico", "cliente"]);
exports.CreateUserInput = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    role: exports.RoleSchema.default("user"),
    display_name: zod_1.z.string().min(1).max(80).optional(),
    avatar_url: zod_1.z.string().url().optional(), // ← nuevo
});
exports.UpdateUserInput = zod_1.z.object({
    email: zod_1.z.string().email().optional(),
    password: zod_1.z.string().min(6).optional(),
    role: exports.RoleSchema.optional(),
    display_name: zod_1.z.string().min(1).max(80).optional(),
    avatar_url: zod_1.z.string().url().optional(), // ← nuevo
});
async function createUserSvc(input) {
    const { email, password, role = "cliente", display_name } = exports.CreateUserInput.parse(input);
    // 1) Crea el usuario en auth (admin)
    const { data, error } = await supabase_client_1.supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name },
    });
    if (error || !data?.user)
        throw new Error(error?.message || "createUser failed");
    const userId = data.user.id;
    const { error: upErr } = await supabase_client_1.supabase
        .from("profiles")
        .upsert({ id: userId, role, display_name: display_name ?? null }, { onConflict: "id" });
    if (upErr)
        throw new Error(upErr.message);
    return { id: userId, email, role, display_name: display_name ?? null };
}
async function updateUserSvc(userId, input) {
    const payload = exports.UpdateUserInput.parse(input);
    if (payload.email || payload.password || payload.display_name) {
        const { error } = await supabase_client_1.supabase.auth.admin.updateUserById(userId, {
            email: payload.email,
            password: payload.password,
            user_metadata: payload.display_name ? { display_name: payload.display_name } : undefined,
        });
        if (error)
            throw new Error(error.message);
    }
    if (payload.role !== undefined || payload.display_name !== undefined) {
        const { error } = await supabase_client_1.supabase
            .from("profiles")
            .update({ role: payload.role, display_name: payload.display_name })
            .eq("id", userId);
        if (error)
            throw new Error(error.message);
    }
    return { id: userId };
}
async function listUsersSvc(page = 1, perPage = 100) {
    const { data, error } = await supabase_client_1.supabase.auth.admin.listUsers({ page, perPage });
    if (error)
        throw new Error(error.message);
    const users = data?.users ?? [];
    const ids = users.map((u) => u.id);
    const rolesById = {};
    if (ids.length) {
        const r = await supabase_client_1.supabase.from("profiles").select("id, role, display_name").in("id", ids);
        if (r.error)
            throw new Error(r.error.message);
        r.data?.forEach((p) => (rolesById[p.id] = { role: p.role, display_name: p.display_name }));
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
//# sourceMappingURL=user.service.js.map