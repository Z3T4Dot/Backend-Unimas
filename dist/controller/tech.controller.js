"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.techUpdateFile = exports.techCreateFile = exports.techListFiles = exports.techListClients = exports.techCancelAppointment = exports.techConfirmAppointment = exports.techListAppointments = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const supabase_client_1 = require("../services/supabase.client");
function todayYYYYMMDD() {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
        .toISOString().slice(0, 10);
}
// ========== CITAS ==========
exports.techListAppointments = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    const date = req.query.date ? String(req.query.date) : null;
    const range = String(req.query.range || (date ? "day" : "next")); // day|today|next
    const days = Number(req.query.days || 7);
    const nowIso = new Date().toISOString();
    let q = supabase_client_1.supabase
        .from("appointments")
        .select("id,status,starts_at,ends_at,duration_min,price,service_id,client_id,confirmed_at")
        .eq("specialist_id", specId);
    if (range === "day" && date) {
        q = q.gte("starts_at", `${date}T00:00:00.000Z`)
            .lt("starts_at", `${date}T23:59:59.999Z`)
            .order("starts_at", { ascending: true });
    }
    else if (range === "today") {
        const d = todayYYYYMMDD();
        q = q.gte("starts_at", `${d}T00:00:00.000Z`)
            .lt("starts_at", `${d}T23:59:59.999Z`)
            .order("starts_at", { ascending: true });
    }
    else {
        // próximos N días
        q = q.gte("starts_at", nowIso)
            .lt("starts_at", new Date(Date.now() + days * 86400000).toISOString())
            .order("starts_at", { ascending: true });
    }
    const { data: apps, error } = await q;
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    if (!apps?.length)
        return res.json({ ok: true, data: [] });
    const serviceIds = [...new Set(apps.map(a => a.service_id).filter(Boolean))];
    const clientIds = [...new Set(apps.map(a => a.client_id).filter(Boolean))];
    const [svcRes, cliRes] = await Promise.all([
        serviceIds.length ? supabase_client_1.supabase.from("services").select("id,name,image_url").in("id", serviceIds) : Promise.resolve({ data: [] }),
        clientIds.length ? supabase_client_1.supabase.from("profiles").select("id,display_name").in("id", clientIds) : Promise.resolve({ data: [] }),
    ]);
    const svcMap = Object.fromEntries((svcRes.data || []).map((s) => [s.id, s]));
    const cliMap = Object.fromEntries((cliRes.data || []).map((c) => [c.id, c]));
    const out = apps.map(a => ({
        ...a,
        service: svcMap[a.service_id] || null,
        client: cliMap[a.client_id] || null,
    }));
    res.json({ ok: true, data: out });
});
exports.techConfirmAppointment = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    const id = req.params.id;
    // verifica pertenencia
    const { data: appt, error } = await supabase_client_1.supabase
        .from("appointments")
        .select("id,specialist_id,status")
        .eq("id", id)
        .single();
    if (error || !appt)
        return res.status(404).json({ ok: false, error: "No existe la cita" });
    if (appt.specialist_id !== specId)
        return res.status(403).json({ ok: false, error: "No permitido" });
    if (appt.status !== "scheduled")
        return res.status(400).json({ ok: false, error: "La cita no está activa" });
    const { error: e2 } = await supabase_client_1.supabase
        .from("appointments")
        .update({ confirmed_at: new Date().toISOString() })
        .eq("id", id);
    if (e2)
        return res.status(400).json({ ok: false, error: e2.message });
    res.json({ ok: true });
});
exports.techCancelAppointment = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    const id = req.params.id;
    const { data: appt, error } = await supabase_client_1.supabase
        .from("appointments")
        .select("id,specialist_id,client_id,status")
        .eq("id", id)
        .single();
    if (error || !appt)
        return res.status(404).json({ ok: false, error: "No existe la cita" });
    if (appt.specialist_id !== specId)
        return res.status(403).json({ ok: false, error: "No permitido" });
    if (appt.status !== "scheduled")
        return res.status(400).json({ ok: false, error: "La cita no está activa" });
    // intenta 'canceled', fallback 'cancelled' si es enum distinto
    const up1 = await supabase_client_1.supabase.from("appointments").update({ status: "canceled" }).eq("id", id);
    if (up1.error && /invalid input value for enum/i.test(up1.error.message)) {
        const up2 = await supabase_client_1.supabase.from("appointments").update({ status: "cancelled" }).eq("id", id);
        if (up2.error)
            return res.status(400).json({ ok: false, error: up2.error.message });
    }
    else if (up1.error) {
        return res.status(400).json({ ok: false, error: up1.error.message });
    }
    // (opcional) registrar cancelación del técnico si quieres métrica
    res.json({ ok: true });
});
// ========== CLIENTES ==========
exports.techListClients = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    // últimas 500 citas para deduplicar clientes (simple y efectivo)
    const { data: apps, error } = await supabase_client_1.supabase
        .from("appointments")
        .select("client_id,starts_at")
        .eq("specialist_id", specId)
        .order("starts_at", { ascending: false })
        .limit(500);
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    const unique = [...new Map((apps || []).map(a => [a.client_id, a])).keys()];
    if (unique.length === 0)
        return res.json({ ok: true, data: [] });
    const { data: clients, error: e2 } = await supabase_client_1.supabase
        .from("profiles")
        .select("id,display_name")
        .in("id", unique);
    if (e2)
        return res.status(400).json({ ok: false, error: e2.message });
    res.json({ ok: true, data: clients });
});
// ========== FICHAS TÉCNICAS ==========
exports.techListFiles = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    const clientId = String(req.query.client_id || "");
    if (!clientId)
        return res.status(400).json({ ok: false, error: "client_id requerido" });
    const { data, error } = await supabase_client_1.supabase
        .from("tech_files")
        .select("id,title,content,created_at,appointment_id,service_id")
        .eq("specialist_id", specId)
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    res.json({ ok: true, data: data || [] });
});
exports.techCreateFile = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    const { client_id, appointment_id, service_id, title, content } = req.body || {};
    if (!client_id || !title || !content)
        return res.status(400).json({ ok: false, error: "client_id, title, content requeridos" });
    const { data, error } = await supabase_client_1.supabase
        .from("tech_files")
        .insert([{ specialist_id: specId, client_id, appointment_id: appointment_id || null, service_id: service_id || null, title, content }])
        .select("id")
        .single();
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    res.json({ ok: true, data });
});
exports.techUpdateFile = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const specId = req?.auth?.user?.id;
    const id = req.params.id;
    const { title, content } = req.body || {};
    if (!title && !content)
        return res.status(400).json({ ok: false, error: "Nada para actualizar" });
    // salvaguarda de propiedad
    const own = await supabase_client_1.supabase.from("tech_files").select("id").eq("id", id).eq("specialist_id", specId).maybeSingle();
    if (own.error)
        return res.status(400).json({ ok: false, error: own.error.message });
    if (!own.data)
        return res.status(404).json({ ok: false, error: "No existe" });
    const { error } = await supabase_client_1.supabase.from("tech_files").update({ title, content }).eq("id", id);
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    res.json({ ok: true });
});
//# sourceMappingURL=tech.controller.js.map