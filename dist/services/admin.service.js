"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listServices = listServices;
exports.createService = createService;
exports.updateService = updateService;
exports.deleteService = deleteService;
exports.listUsers = listUsers;
exports.updateUserRole = updateUserRole;
exports.workerDailySchedule = workerDailySchedule;
exports.workersDailyTotals = workersDailyTotals;
exports.workerTopClients = workerTopClients;
const supabase_client_1 = require("./supabase.client");
/* =========================
   Servicios
========================= */
async function listServices() {
    const { data, error } = await supabase_client_1.supabase
        .from("services")
        .select("id, name, duration_min, price, active, image_url")
        .order("name", { ascending: true })
        .returns();
    if (error)
        throw error;
    return data ?? [];
}
async function createService(body) {
    const { name, duration_min, price, active = true, image_url = null, } = body || {};
    const payload = {
        // validaciones mínimas (evitan undefined)
        name: String(name ?? ""),
        duration_min: Number(duration_min ?? 0),
        price: Number(price ?? 0),
        active: Boolean(active),
        image_url: image_url ?? null,
    };
    const { data, error } = await supabase_client_1.supabase
        .from("services")
        .insert(payload)
        .select()
        .single()
        .returns();
    if (error)
        throw error;
    return data;
}
async function updateService(id, body) {
    const payload = {};
    ["name", "duration_min", "price", "active", "image_url"].forEach((k) => {
        if (body[k] !== undefined)
            payload[k] = body[k];
    });
    const { data, error } = await supabase_client_1.supabase
        .from("services")
        .update(payload)
        .eq("id", id)
        .select()
        .single()
        .returns();
    if (error)
        throw error;
    return data;
}
async function deleteService(id) {
    const { error } = await supabase_client_1.supabase.from("services").delete().eq("id", id);
    if (error)
        throw error;
}
/* =========================
   Usuarios (roles)
========================= */
async function listUsers(role) {
    let q = supabase_client_1.supabase
        .from("profiles")
        .select("id, display_name, role, phone, created_at, auth:auth.users!inner(email)");
    if (role)
        q = q.eq("role", role);
    const { data, error } = await q
        .order("display_name", { ascending: true })
        .returns();
    if (error)
        throw error;
    const normalized = (data ?? []).map((r) => ({
        id: r.id,
        display_name: r.display_name,
        role: r.role,
        phone: r.phone,
        created_at: r.created_at,
        email: r.auth?.email ?? null,
    }));
    return normalized;
}
async function updateUserRole(userId, role) {
    const allowed = ["cliente", "tecnico", "admin"];
    if (!allowed.includes(role))
        throw new Error("Rol inválido");
    const { data, error } = await supabase_client_1.supabase
        .from("profiles")
        .update({ role })
        .eq("id", userId)
        .select("id, display_name, role")
        .single()
        .returns();
    if (error)
        throw error;
    return data;
}
/* =========================
   Reportes
========================= */
function dayRange(dateISO) {
    // YYYY-MM-DD → [start,end) en UTC
    const start = new Date(`${dateISO}T00:00:00.000Z`);
    const end = new Date(`${dateISO}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    return { start: start.toISOString(), end: end.toISOString() };
}
async function workerDailySchedule(workerId, dateISO) {
    const { start, end } = dayRange(dateISO);
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .select(`
      id, starts_at, ends_at, status, price,
      service:services(name),
      client:profiles!appointments_client_id_fkey(display_name, id)
    `)
        .eq("specialist_id", workerId)
        .gte("starts_at", start)
        .lt("starts_at", end)
        .order("starts_at", { ascending: true })
        .returns();
    if (error)
        throw error;
    return data ?? [];
}
async function workersDailyTotals(dateISO) {
    const { start, end } = dayRange(dateISO);
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .select(`
      id, specialist_id, status, price,
      specialist:profiles!appointments_specialist_id_fkey(display_name)
    `)
        .gte("starts_at", start)
        .lt("starts_at", end)
        .returns();
    if (error)
        throw error;
    const map = new Map();
    for (const a of data ?? []) {
        const key = a.specialist_id;
        const name = a.specialist?.display_name ?? "—";
        if (!map.has(key)) {
            map.set(key, {
                specialist_id: key,
                specialist_name: name,
                scheduled: 0,
                completed: 0,
            });
        }
        const row = map.get(key);
        const price = Number(a.price ?? 0);
        if (a.status === "completed")
            row.completed += price;
        else if (a.status === "scheduled")
            row.scheduled += price;
    }
    return Array.from(map.values()).sort((a, b) => b.completed - a.completed);
}
async function workerTopClients(workerId, fromISO, toISO, limit = 10) {
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .select(`
      id, client_id, price,
      client:profiles!appointments_client_id_fkey(display_name, email)
    `)
        .eq("specialist_id", workerId)
        .gte("starts_at", new Date(`${fromISO}T00:00:00.000Z`).toISOString())
        .lt("starts_at", new Date(`${toISO}T00:00:00.000Z`).toISOString())
        .returns();
    if (error)
        throw error;
    const map = new Map();
    for (const a of data ?? []) {
        const id = a.client_id;
        const name = a.client?.display_name ?? "—";
        const email = a.client?.email ?? null;
        if (!map.has(id)) {
            map.set(id, { client_id: id, name, email, total: 0, count: 0 });
        }
        const row = map.get(id);
        row.total += Number(a.price ?? 0);
        row.count += 1;
    }
    return Array.from(map.values())
        .sort((a, b) => b.total - a.total || b.count - a.count)
        .slice(0, limit);
}
//# sourceMappingURL=admin.service.js.map