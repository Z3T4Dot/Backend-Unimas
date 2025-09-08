"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteSubtypeAdmin = exports.upsertSubtypesAdmin = exports.listSubtypesAdmin = exports.dailySchedulesCtrl = exports.dailyReportCtrl = exports.deleteServiceCtrl = exports.updateServiceCtrl = exports.createServiceCtrl = exports.listServicesCtrl = exports.updateUserRoleCtrl = exports.listUsersCtrl = void 0;
exports.getWorkingHoursAdmin = getWorkingHoursAdmin;
exports.saveWorkingHoursAdmin = saveWorkingHoursAdmin;
const supabase_client_1 = require("../services/supabase.client");
const asyncHandler_1 = require("../utils/asyncHandler");
/** ---------- USERS ---------- **/
const listUsersCtrl = async (req, res) => {
    try {
        const role = req.query.role?.toLowerCase();
        let q = supabase_client_1.supabase
            .from("profiles")
            .select("id, role, display_name, created_at");
        if (role)
            q = q.eq("role", role);
        const { data: profiles, error } = await q.order("created_at", {
            ascending: false,
        });
        if (error)
            throw error;
        // Añadimos el email desde auth (N+1, suficiente para volúmenes bajos).
        const out = await Promise.all((profiles || []).map(async (p) => {
            const { data: au } = await supabase_client_1.supabase.auth.admin.getUserById(p.id);
            return {
                id: p.id,
                email: au?.user?.email ?? null,
                role: p.role,
                display_name: p.display_name,
                created_at: p.created_at,
            };
        }));
        res.json({ ok: true, data: out });
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
};
exports.listUsersCtrl = listUsersCtrl;
const updateUserRoleCtrl = async (req, res) => {
    try {
        const { id } = req.params;
        const role = String(req.body?.role || "").toLowerCase();
        if (!["cliente", "tecnico", "admin"].includes(role)) {
            return res.status(400).json({ ok: false, error: "Rol inválido" });
        }
        const { error } = await supabase_client_1.supabase
            .from("profiles")
            .update({ role })
            .eq("id", id);
        if (error)
            throw error;
        res.json({ ok: true });
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
};
exports.updateUserRoleCtrl = updateUserRoleCtrl;
/** ---------- SERVICES (con subtipos) ---------- **/
const listServicesCtrl = async (_req, res) => {
    try {
        const { data, error } = await supabase_client_1.supabase
            .from("services")
            .select("id, name, price, duration_min, image_url, created_at, service_subtypes(id, name, price, duration_min)")
            .order("name", { ascending: true });
        if (error)
            throw error;
        res.json({ ok: true, data });
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
};
exports.listServicesCtrl = listServicesCtrl;
const createServiceCtrl = async (req, res) => {
    try {
        const { name, price, duration_min, image_url, subtypes } = req.body || {};
        if (!name || !duration_min || price == null) {
            return res
                .status(400)
                .json({ ok: false, error: "name/price/duration_min requeridos" });
        }
        // 1) crea servicio
        const { data: svc, error: insErr } = await supabase_client_1.supabase
            .from("services")
            .insert({ name, price, duration_min, image_url: image_url ?? null })
            .select("id")
            .single();
        if (insErr)
            throw insErr;
        // 2) subtipos opcionales
        if (Array.isArray(subtypes) && subtypes.length > 0) {
            const rows = subtypes.map((s) => ({
                service_id: svc.id,
                name: s.name,
                duration_min: s.duration_min,
                price: s.price,
            }));
            const { error: stErr } = await supabase_client_1.supabase
                .from("service_subtypes")
                .insert(rows);
            if (stErr)
                throw stErr;
        }
        res.status(201).json({ ok: true, id: svc.id });
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
};
exports.createServiceCtrl = createServiceCtrl;
const updateServiceCtrl = async (req, res) => {
    try {
        const { id } = req.params;
        const patch = (({ name, price, duration_min, image_url }) => ({
            name,
            price,
            duration_min,
            image_url,
        }))(req.body || {});
        const { error } = await supabase_client_1.supabase
            .from("services")
            .update(patch)
            .eq("id", id);
        if (error)
            throw error;
        res.json({ ok: true });
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
};
exports.updateServiceCtrl = updateServiceCtrl;
const deleteServiceCtrl = async (req, res) => {
    try {
        const { id } = req.params;
        // Borra subtipos primero (FK on delete cascade también valdría si la pusiste)
        await supabase_client_1.supabase.from("service_subtypes").delete().eq("service_id", id);
        const { error } = await supabase_client_1.supabase.from("services").delete().eq("id", id);
        if (error)
            throw error;
        res.json({ ok: true });
    }
    catch (e) {
        res.status(500).json({ ok: false, error: e.message });
    }
};
exports.deleteServiceCtrl = deleteServiceCtrl;
/** Helpers */
function getDayRange(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || "")) {
        throw new Error("date debe ser YYYY-MM-DD");
    }
    const start = new Date(`${dateStr}T00:00:00.000Z`);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 1);
    return {
        startISO: start.toISOString(),
        endISO: end.toISOString(),
        weekday0to6: start.getUTCDay(), // 0=Dom ... 6=Sáb
    };
}
/** ============ REPORTES: /admin/reports/daily ============ */
const dailyReportCtrl = async (req, res) => {
    try {
        const dateStr = String(req.query.date || "");
        const { startISO, endISO } = getDayRange(dateStr);
        // Traemos las citas del día (no canceladas)
        const { data: appts, error: apErr } = await supabase_client_1.supabase
            .from("appointments")
            .select("id, specialist_id, price, duration_min, status")
            .gte("starts_at", startISO)
            .lt("starts_at", endISO)
            .neq("status", "canceled");
        if (apErr)
            throw apErr;
        // Agrupamos en memoria por especialista
        const groups = new Map();
        for (const a of appts || []) {
            const g = groups.get(a.specialist_id) || {
                specialist_id: a.specialist_id,
                count: 0,
                total_amount: 0,
                total_min: 0,
            };
            g.count += 1;
            g.total_amount += Number(a.price || 0);
            g.total_min += Number(a.duration_min || 0);
            groups.set(a.specialist_id, g);
        }
        const ids = [...groups.keys()];
        let profs = [];
        if (ids.length) {
            const { data: pData, error: pErr } = await supabase_client_1.supabase
                .from("profiles")
                .select("id, display_name")
                .in("id", ids);
            if (pErr)
                throw pErr;
            profs = pData || [];
        }
        // emails (auth) — N consultas pero pequeño volumen en admin
        const out = await Promise.all([...groups.values()].map(async (row) => {
            const prof = profs.find((p) => p.id === row.specialist_id);
            const { data: au } = await supabase_client_1.supabase.auth.admin.getUserById(row.specialist_id);
            return {
                specialist_id: row.specialist_id,
                name: prof?.display_name ?? null,
                email: au?.user?.email ?? null,
                count: row.count,
                total_amount: row.total_amount,
                total_min: row.total_min,
            };
        }));
        res.json({ ok: true, data: out });
    }
    catch (e) {
        res.status(400).json({ ok: false, error: e.message });
    }
};
exports.dailyReportCtrl = dailyReportCtrl;
/** ============ HORARIOS: /admin/schedules ============ */
/** Rango de día (UTC). Ajusta a tu TZ si lo prefieres. */
const dailySchedulesCtrl = async (req, res) => {
    try {
        const dateStr = String(req.query.date || "");
        const { startISO, endISO, weekday0to6 } = getDayRange(dateStr);
        // Técnicos (y admin como técnico)
        const { data: techs, error: tErr } = await supabase_client_1.supabase
            .from("profiles")
            .select("id, display_name, role")
            .in("role", ["tecnico", "admin"])
            .order("display_name", { ascending: true });
        if (tErr)
            throw tErr;
        // --- HORARIOS (no romper si la tabla/columnas no existen) ---
        let hours = [];
        try {
            const hq = await supabase_client_1.supabase
                .from("business_hours")
                .select("specialist_id, weekday, open_time, close_time")
                .eq("weekday", weekday0to6);
            if (hq.error) {
                // No rompas el endpoint por esto: deja hours vacío
                // console.warn("business_hours error:", hq.error.message);
            }
            else {
                hours = hq.data || [];
            }
        }
        catch {
            // Ignora por completo si la tabla no existe todavía
            hours = [];
        }
        // Citas del día (no canceladas)
        const { data: appts, error: aErr } = await supabase_client_1.supabase
            .from("appointments")
            .select("id, specialist_id, service_id, client_id, starts_at, ends_at, price, status")
            .gte("starts_at", startISO)
            .lt("starts_at", endISO)
            .neq("status", "canceled");
        if (aErr)
            throw aErr;
        // Nombres de servicios
        const svcIds = Array.from(new Set((appts || []).map((a) => a.service_id))).filter(Boolean);
        let svcMap = new Map();
        if (svcIds.length) {
            const { data: sData, error: sErr } = await supabase_client_1.supabase
                .from("services")
                .select("id, name")
                .in("id", svcIds);
            if (!sErr && sData)
                svcMap = new Map(sData.map((s) => [s.id, s.name]));
        }
        const data = (techs || []).map((t) => {
            // horas del técnico t
            const h = hours
                .filter((x) => x.specialist_id === t.id)
                .map((x) => ({ start: x.open_time, end: x.close_time }));
            // citas del día
            const items = (appts || [])
                .filter((a) => a.specialist_id === t.id)
                .map((a) => ({
                id: a.id,
                service_id: a.service_id,
                service_name: svcMap.get(a.service_id) || null,
                client_id: a.client_id,
                starts_at: a.starts_at,
                ends_at: a.ends_at,
                price: a.price,
                status: a.status,
            }));
            const total_amount = items.reduce((acc, it) => acc + Number(it.price || 0), 0);
            return {
                specialist: { id: t.id, name: t.display_name, role: t.role },
                hours: h, // [] si no hay tabla/filas
                appointments: items,
                total_amount,
            };
        });
        res.json({ ok: true, data });
    }
    catch (e) {
        res.status(400).json({ ok: false, error: e.message });
    }
};
exports.dailySchedulesCtrl = dailySchedulesCtrl;
exports.listSubtypesAdmin = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { serviceId } = req.params;
    const { data, error } = await supabase_client_1.supabase
        .from("service_subtypes")
        .select("id, name, duration_min, price")
        .eq("service_id", serviceId)
        .order("name", { ascending: true });
    if (error)
        throw error;
    res.json({ ok: true, data });
});
// POST /admin/services/:serviceId/subtypes
exports.upsertSubtypesAdmin = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const serviceId = String(req.params.serviceId);
    // esperamos { subtypes: [{id?, name, duration_min, price}, ...] }
    const input = Array.isArray(req.body?.subtypes) ? req.body.subtypes : [];
    // normaliza: quita id si viene falsy, y añade service_id
    const rows = input.map((x) => {
        const id = typeof x.id === "string" && x.id.trim() ? x.id.trim() : undefined;
        return {
            ...(id ? { id } : {}), // <-- no enviar id:null
            service_id: serviceId,
            name: String(x.name || "").trim(),
            duration_min: Number(x.duration_min || 0),
            price: Number(x.price || 0),
        };
    });
    // valida rápidamente
    if (rows.length === 0 ||
        rows.some((r) => !r.name || r.duration_min <= 0 || r.price < 0)) {
        return res
            .status(400)
            .json({ ok: false, error: "Datos de subtipos inválidos" });
    }
    // upsert por id; los que no tienen id se insertan con default
    const { data, error } = await supabase_client_1.supabase
        .from("service_subtypes")
        .upsert(rows, { onConflict: "id" }) // si trae id, actualiza; si no, inserta
        .select("*")
        .order("name", { ascending: true });
    if (error) {
        return res.status(500).json({ ok: false, error: error.message });
    }
    res.json({ ok: true, data });
});
exports.deleteSubtypeAdmin = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { serviceId, subtypeId } = req.params;
    const { error } = await supabase_client_1.supabase
        .from("service_subtypes")
        .delete()
        .eq("id", subtypeId)
        .eq("service_id", serviceId);
    if (error)
        throw error;
    res.json({ ok: true });
});
// Normaliza a 'HH:MM:SS'
function toHHMMSS(raw) {
    if (!raw)
        return "";
    let t = String(raw).trim().toLowerCase();
    // Quitar sufijos localizados frecuentes
    t = t
        .replace(/\s*a\.?m\.?/g, "")
        .replace(/\s*p\.?m\.?/g, "")
        .trim();
    // Si viene ISO
    if (t.includes("t")) {
        const d = new Date(t);
        if (!Number.isNaN(+d)) {
            const hh = String(d.getHours()).padStart(2, "0");
            const mm = String(d.getMinutes()).padStart(2, "0");
            return `${hh}:${mm}:00`;
        }
    }
    // 09:00 -> 09:00:00
    if (/^\d{2}:\d{2}$/.test(t))
        return `${t}:00`;
    if (/^\d{2}:\d{2}:\d{2}$/.test(t))
        return t;
    // Último intento: parsear "9:00" a "09:00:00"
    const m = t.match(/^(\d{1,2}):(\d{2})/);
    if (m) {
        const hh = String(Number(m[1])).padStart(2, "0");
        const mm = m[2];
        return `${hh}:${mm}:00`;
    }
    return "";
}
// Convierte weekday cliente -> DB (soporta 0..6 o 1..7)
function normalizeWeekdayForDB(day, base) {
    return base === 1 ? (day + 1 === 8 ? 1 : day + 1) : day; // si base=1: 0(dom) ->1; 6(sáb) ->7
}
// Deduce si la DB guarda 0..6 o 1..7
async function detectWeekdayBase() {
    const { data, error } = await supabase_client_1.supabase
        .from("business_hours")
        .select("weekday")
        .limit(1);
    if (error || !data || data.length === 0)
        return 0; // por defecto 0..6
    const wd = Number(data[0].weekday);
    // si encontramos 0 o 6 parece 0..6; si 1 o 7 parece 1..7
    if (wd === 0 || wd === 6)
        return 0;
    if (wd === 1 || wd === 7)
        return 1;
    return 0;
}
// GET /admin/working-hours/:techId
async function getWorkingHoursAdmin(req, res) {
    try {
        const techId = String(req.params.techId);
        const role = req.user?.role || "";
        const userId = req.user?.id;
        if (role === "tecnico" && userId !== techId) {
            return res.status(403).json({ ok: false, error: "Forbidden" });
        }
        const { data, error } = await supabase_client_1.supabase
            .from("business_hours")
            .select("id, weekday, open_time, close_time, active")
            .eq("specialist_id", techId)
            .order("weekday", { ascending: true })
            .order("open_time", { ascending: true });
        if (error) {
            return res.status(500).json({ ok: false, error: error.message });
        }
        const weekly = {};
        (data || []).forEach((r) => {
            const key = String(r.weekday);
            if (!weekly[key])
                weekly[key] = [];
            weekly[key].push({
                id: r.id,
                start: r.open_time, // 'HH:MM:SS'
                end: r.close_time,
                active: !!r.active,
            });
        });
        return res.json({ ok: true, data: { weekly } });
    }
    catch (e) {
        return res
            .status(500)
            .json({ ok: false, error: e?.message || "Internal error" });
    }
}
// PUT /admin/working-hours/:techId
// body: { weekly: { "0":[{start,end,active?}], "1":[...], ... } }
async function saveWorkingHoursAdmin(req, res) {
    try {
        const techId = String(req.params.techId);
        const role = req.user?.role || "";
        const userId = req.user?.id;
        if (role === "tecnico" && userId !== techId) {
            return res.status(403).json({ ok: false, error: "Forbidden" });
        }
        const weekly = req.body?.weekly || {};
        const detectedBase = await detectWeekdayBase(); // 0..6 o 1..7
        const rows = [];
        for (const key of Object.keys(weekly)) {
            const clientDay = Number(key); // 0..6 desde el editor
            const weekday = normalizeWeekdayForDB(clientDay, detectedBase);
            const slots = Array.isArray(weekly[key]) ? weekly[key] : [];
            for (const s of slots) {
                const start = toHHMMSS(String(s.start || ""));
                const end = toHHMMSS(String(s.end || ""));
                if (!start || !end)
                    continue;
                rows.push({
                    specialist_id: techId,
                    weekday,
                    open_time: start,
                    close_time: end,
                    active: s.active === false ? false : true,
                });
            }
        }
        // Reemplazo total del horario del especialista
        const del = await supabase_client_1.supabase
            .from("business_hours")
            .delete()
            .eq("specialist_id", techId);
        if (del.error) {
            return res.status(500).json({ ok: false, error: del.error.message });
        }
        if (rows.length > 0) {
            const ins = await supabase_client_1.supabase
                .from("business_hours")
                .insert(rows)
                .select("id");
            if (ins.error) {
                return res.status(500).json({ ok: false, error: ins.error.message });
            }
        }
        return res.json({ ok: true });
    }
    catch (e) {
        return res
            .status(500)
            .json({ ok: false, error: e?.message || "Internal error" });
    }
}
//# sourceMappingURL=admin.controller.js.map