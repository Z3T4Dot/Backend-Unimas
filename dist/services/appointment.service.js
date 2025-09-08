"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listAppointmentsSvc = listAppointmentsSvc;
exports.createAppointmentSvc = createAppointmentSvc;
exports.rescheduleAppointmentSvc = rescheduleAppointmentSvc;
exports.cancelAppointmentSvc = cancelAppointmentSvc;
exports.getAvailabilitySvc = getAvailabilitySvc;
const zod_1 = require("zod");
const supabase_client_1 = require("./supabase.client");
const luxon_1 = require("luxon");
// Normaliza '08:00', '08:00:00', '08:00:00+00' -> '08:00'
function toHHMM(raw, fallback = "08:00") {
    const s = String(raw ?? "");
    const m = s.match(/^(\d{2}):(\d{2})/);
    return m ? `${m[1]}:${m[2]}` : fallback;
}
const CreateSchema = zod_1.z.object({
    client_id: zod_1.z.string().uuid(),
    specialist_id: zod_1.z.string().uuid(),
    service_id: zod_1.z.string().uuid(),
    starts_at: zod_1.z.string().datetime(),
    price: zod_1.z.number().optional(),
    notes: zod_1.z.string().optional(),
});
const RescheduleSchema = zod_1.z.object({
    id: zod_1.z.string().uuid(),
    new_starts_at: zod_1.z.string().datetime(),
});
function addMinutes(d, m) {
    return new Date(d.getTime() + m * 60000);
}
const iso = (d) => d.toISOString();
async function listAppointmentsSvc(params) {
    let q = supabase_client_1.supabase
        .from("appointments")
        .select("*, services(name, duration_min, price)")
        .order("starts_at");
    if (params.from)
        q = q.gte("starts_at", params.from);
    if (params.to)
        q = q.lte("starts_at", params.to);
    if (params.scope === "tech" && params.userId)
        q = q.eq("specialist_id", params.userId);
    else if (params.scope === "mine" && params.userId)
        q = q.eq("client_id", params.userId);
    const { data, error } = await q;
    if (error)
        throw new Error(error.message);
    return data;
}
async function createAppointmentSvc(input) {
    const payload = CreateSchema.parse(input);
    const svc = await supabase_client_1.supabase
        .from("services")
        .select("duration_min, price")
        .eq("id", payload.service_id)
        .single();
    if (svc.error || !svc.data)
        throw new Error("Servicio no encontrado");
    const starts = new Date(payload.starts_at);
    const ends = addMinutes(starts, svc.data.duration_min);
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .insert({
        client_id: payload.client_id,
        specialist_id: payload.specialist_id,
        service_id: payload.service_id,
        starts_at: iso(starts),
        ends_at: iso(ends),
        price: payload.price ?? svc.data.price,
        status: "scheduled",
        notes: payload.notes ?? null,
    })
        .select("*")
        .single();
    if (error)
        throw new Error(error.message); // incluye solapamiento
    return data;
}
async function rescheduleAppointmentSvc(input) {
    const { id, new_starts_at } = RescheduleSchema.parse(input);
    const appt = await supabase_client_1.supabase
        .from("appointments")
        .select("service_id")
        .eq("id", id)
        .single();
    if (appt.error || !appt.data)
        throw new Error("Cita no encontrada");
    const svc = await supabase_client_1.supabase
        .from("services")
        .select("duration_min")
        .eq("id", appt.data.service_id)
        .single();
    if (svc.error || !svc.data)
        throw new Error("Servicio inválido");
    const starts = new Date(new_starts_at);
    const ends = addMinutes(starts, svc.data.duration_min);
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .update({
        starts_at: iso(starts),
        ends_at: iso(ends),
        status: "rescheduled",
    })
        .eq("id", id)
        .select("*")
        .single();
    if (error)
        throw new Error(error.message);
    return data;
}
async function cancelAppointmentSvc(id) {
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .update({ status: "cancelled" })
        .eq("id", id)
        .select("*")
        .single();
    if (error)
        throw new Error(error.message);
    return data;
}
async function getAvailabilitySvc(dateISO, specialistId, durationMin) {
    if (!dateISO || !specialistId || !durationMin)
        return [];
    const day = luxon_1.DateTime.fromISO(dateISO, { zone: "UTC" });
    if (!day.isValid)
        throw new Error("Fecha inválida (usa YYYY-MM-DD).");
    // Luxon weekday: 1..7 (1=lun). Nuestra tabla usa 1..7.
    const weekday = day.weekday; // 1..7
    // Horario laboral
    const { data: bhRows, error: e1 } = await supabase_client_1.supabase
        .from("business_hours")
        .select("open_time, close_time")
        .eq("weekday", weekday)
        .eq("specialist_id", specialistId);
    if (e1)
        throw new Error(e1.message);
    const open = toHHMM(bhRows?.[0]?.open_time, "08:00");
    const close = toHHMM(bhRows?.[0]?.close_time, "17:00");
    const startDay = luxon_1.DateTime.fromISO(`${dateISO}T${open}`, { zone: "UTC" });
    const endDay = luxon_1.DateTime.fromISO(`${dateISO}T${close}`, { zone: "UTC" });
    if (!startDay.isValid || !endDay.isValid) {
        throw new Error(`Horario inválido: open='${open}' close='${close}'`);
    }
    // Citas existentes del especialista
    const { data: apps, error: e2 } = await supabase_client_1.supabase
        .from("appointments")
        .select("starts_at, ends_at")
        .eq("specialist_id", specialistId)
        .gte("starts_at", startDay.toISO())
        .lt("starts_at", endDay.toISO());
    if (e2)
        throw new Error(e2.message);
    const busy = (apps || []).map((a) => luxon_1.Interval.fromDateTimes(luxon_1.DateTime.fromISO(a.starts_at), luxon_1.DateTime.fromISO(a.ends_at)));
    // Slots sin solape
    const step = 5;
    const slots = [];
    for (let t = startDay; t.plus({ minutes: durationMin }) <= endDay; t = t.plus({ minutes: step })) {
        const slot = luxon_1.Interval.fromDateTimes(t, t.plus({ minutes: durationMin }));
        if (!busy.some((b) => b.overlaps(slot)))
            slots.push(t.toFormat("HH:mm"));
    }
    return slots;
}
//# sourceMappingURL=appointment.service.js.map