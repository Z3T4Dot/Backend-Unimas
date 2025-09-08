"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAvailability = exports.cancelAppointment = exports.rescheduleAppointment = exports.createAppointment = exports.listMyAppointments = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const appointment_service_1 = require("../services/appointment.service");
const luxon_1 = require("luxon");
const service_service_1 = require("../services/service.service");
const supabase_client_1 = require("../services/supabase.client");
/**
 * GET /calendar/appointments   (alias de /calendar/my-appointments)
 * Query: ?status=scheduled|canceled|completed|all  (default: scheduled)
 */
exports.listMyAppointments = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const userId = req?.auth?.user?.id;
    if (!userId)
        return res.status(401).json({ ok: false, error: "No auth" });
    const status = String(req.query.status || "scheduled");
    // 1) Trae citas "planas"
    let q = supabase_client_1.supabase
        .from("appointments")
        .select("id,status,starts_at,ends_at,duration_min,price,service_id,specialist_id,client_id")
        .eq("client_id", userId)
        .order("starts_at", { ascending: true });
    if (status !== "all")
        q = q.eq("status", status);
    const { data: apps, error } = await q;
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    if (!apps || apps.length === 0) {
        return res.json({ ok: true, data: [] });
    }
    // 2) Resuelve servicios y especialistas en lote
    const serviceIds = Array.from(new Set(apps.map((a) => a.service_id).filter(Boolean)));
    const specIds = Array.from(new Set(apps.map((a) => a.specialist_id).filter(Boolean)));
    const [svcRes, specRes] = await Promise.all([
        serviceIds.length
            ? supabase_client_1.supabase
                .from("services")
                .select("id,name,image_url")
                .in("id", serviceIds)
            : Promise.resolve({ data: [], error: null }),
        specIds.length
            ? supabase_client_1.supabase.from("profiles").select("id,display_name").in("id", specIds)
            : Promise.resolve({ data: [], error: null }),
    ]);
    if (svcRes.error)
        return res.status(400).json({ ok: false, error: svcRes.error.message });
    if (specRes.error)
        return res.status(400).json({ ok: false, error: specRes.error.message });
    const svcMap = Object.fromEntries((svcRes.data || []).map((s) => [s.id, s]));
    const specMap = Object.fromEntries((specRes.data || []).map((p) => [p.id, p]));
    // 3) Ensambla salida con shape amigable al front
    const out = apps.map((a) => ({
        id: a.id,
        status: a.status,
        starts_at: a.starts_at,
        ends_at: a.ends_at,
        duration_min: a.duration_min,
        price: a.price,
        service: svcMap[a.service_id] || null, // { id,name,image_url }
        specialist: specMap[a.specialist_id] || null, // { id,display_name }
    }));
    return res.json({ ok: true, data: out });
});
exports.createAppointment = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { client_id, specialist_id, service_id, subtype_id, starts_at } = req.body;
    const { duration_min, price } = await (0, service_service_1.getEffectiveDurationAndPrice)(service_id, subtype_id); // NEW
    const ends_at = luxon_1.DateTime.fromISO(starts_at)
        .plus({ minutes: duration_min })
        .toISO(); // NEW
    // REUTILIZADO: inserción en appointments; solo añadimos ends_at/duration_min/price
    const { data, error } = await supabase_client_1.supabase
        .from("appointments")
        .insert([
        {
            client_id,
            specialist_id,
            service_id,
            subtype_id: subtype_id ?? null,
            starts_at,
            ends_at,
            duration_min,
            price,
        },
    ])
        .select()
        .single();
    if (error)
        return res.status(400).json({ ok: false, error: error.message });
    res.json({ ok: true, data });
});
// PATCH /calendar/appointments/:id/reschedule
exports.rescheduleAppointment = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const id = req.params.id;
    const { starts_at } = req.body; // ISO
    if (!starts_at)
        return res.status(400).json({ ok: false, error: "starts_at requerido" });
    const { data: appt, error } = await supabase_client_1.supabase
        .from("appointments")
        .select("id, specialist_id, service_id, subtype_id, duration_min, status")
        .eq("id", id)
        .single();
    if (error || !appt)
        return res.status(404).json({ ok: false, error: "No existe la cita" });
    if (appt.status !== "scheduled")
        return res
            .status(400)
            .json({ ok: false, error: "Solo se puede reagendar citas activas" });
    // duración efectiva (si tu tabla ya la guarda, úsala)
    const durationMin = appt.duration_min ||
        (await (0, service_service_1.getEffectiveDurationAndPrice)(appt.service_id, appt.subtype_id))
            .duration_min;
    const ends_at = luxon_1.DateTime.fromISO(starts_at)
        .plus({ minutes: durationMin })
        .toISO();
    // intento de update (el constraint appt_no_overlap evita colisiones)
    const { data: upd, error: e2 } = await supabase_client_1.supabase
        .from("appointments")
        .update({ starts_at, ends_at })
        .eq("id", id)
        .select()
        .single();
    if (e2)
        return res.status(400).json({ ok: false, error: e2.message });
    res.json({ ok: true, data: upd });
});
// PATCH /calendar/appointments/:id/cancel
exports.cancelAppointment = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const id = req.params.id;
    const { data: appt, error } = await supabase_client_1.supabase
        .from("appointments")
        .select("id, client_id, status")
        .eq("id", id)
        .single();
    if (error || !appt)
        return res.status(404).json({ ok: false, error: "No existe la cita" });
    if (appt.status !== "scheduled")
        return res
            .status(400)
            .json({ ok: false, error: "La cita ya no está activa" });
    // 1) marcar cancelada
    const { error: e1 } = await supabase_client_1.supabase
        .from("appointments")
        .update({ status: "canceled" })
        .eq("id", id);
    if (e1)
        return res.status(400).json({ ok: false, error: e1.message });
    // 2) registrar cancelación
    const { error: e2 } = await supabase_client_1.supabase
        .from("appointment_cancellations")
        .insert([{ appointment_id: id, client_id: appt.client_id }]);
    if (e2)
        return res.status(400).json({ ok: false, error: e2.message });
    // 3) contar cancelaciones del mes y suspender si >=3
    const now = luxon_1.DateTime.now();
    const monthStart = now.startOf("month").toISO();
    const nextMonthStart = now.plus({ months: 1 }).startOf("month").toISO();
    const { count, error: e3 } = await supabase_client_1.supabase
        .from("appointment_cancellations")
        .select("id", { count: "exact", head: true })
        .eq("client_id", appt.client_id)
        .gte("canceled_at", monthStart)
        .lt("canceled_at", nextMonthStart);
    if (e3)
        return res.status(400).json({ ok: false, error: e3.message });
    if ((count ?? 0) >= 3) {
        const { error: e4 } = await supabase_client_1.supabase
            .from("profiles")
            .update({ suspended_until: nextMonthStart })
            .eq("id", appt.client_id);
        if (e4)
            return res.status(400).json({ ok: false, error: e4.message });
        return res.json({
            ok: true,
            suspended_until: nextMonthStart,
            message: "Cuenta suspendida por exceder cancelaciones este mes.",
        });
    }
    res.json({ ok: true });
});
exports.getAvailability = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    try {
        const date = String(req.query.date || "");
        const specialistId = String(req.query.specialistId || "");
        // Soportar ambas firmas:
        // A) duration_min directo
        // B) serviceId (+ subtypeId) y calculamos duración
        let durationMin = parseInt(String(req.query.duration_min || "0"), 10);
        if (!date || !specialistId) {
            return res.status(400).json({
                ok: false,
                error: "Parámetros requeridos: date y specialistId",
            });
        }
        if (!durationMin) {
            const serviceId = req.query.serviceId || "";
            const subtypeId = req.query.subtypeId || "";
            if (!serviceId) {
                return res.status(400).json({
                    ok: false,
                    error: "Falta duration_min o serviceId. Proporciona alguno de los dos (y opcional subtypeId).",
                });
            }
            try {
                const { duration_min } = await (0, service_service_1.getEffectiveDurationAndPrice)(serviceId, subtypeId || undefined);
                durationMin = duration_min;
            }
            catch (e) {
                return res.status(400).json({
                    ok: false,
                    error: "Servicio inválido",
                });
            }
        }
        const slots = await (0, appointment_service_1.getAvailabilitySvc)(date, specialistId, durationMin);
        return res.json({ ok: true, slots });
    }
    catch (err) {
        console.error("[availability] error:", err?.message, err);
        return res
            .status(400)
            .json({ ok: false, error: err?.message || "Bad request" });
    }
});
//# sourceMappingURL=appointment.controller.js.map