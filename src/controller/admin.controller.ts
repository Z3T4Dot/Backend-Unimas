import type { Request, Response } from "express";
import { supabase } from "../services/supabase.client";
import { asyncHandler } from "../utils/asyncHandler";

/** ---------- USERS ---------- **/

export const listUsersCtrl = async (req: Request, res: Response) => {
  try {
    const role = (req.query.role as string | undefined)?.toLowerCase();
    let q = supabase
      .from("profiles")
      .select("id, role, display_name, created_at");
    if (role) q = q.eq("role", role);

    const { data: profiles, error } = await q.order("created_at", {
      ascending: false,
    });
    if (error) throw error;

    // Añadimos el email desde auth (N+1, suficiente para volúmenes bajos).
    const out = await Promise.all(
      (profiles || []).map(async (p) => {
        const { data: au } = await supabase.auth.admin.getUserById(p.id);
        return {
          id: p.id,
          email: au?.user?.email ?? null,
          role: p.role,
          display_name: p.display_name,
          created_at: p.created_at,
        };
      })
    );

    res.json({ ok: true, data: out });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e.message });
  }
};

export const updateUserRoleCtrl = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const role = String(req.body?.role || "").toLowerCase();
    if (!["cliente", "tecnico", "admin"].includes(role)) {
      return res.status(400).json({ ok: false, error: "Rol inválido" });
    }

    const { error } = await supabase
      .from("profiles")
      .update({ role })
      .eq("id", id);

    if (error) throw error;
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e.message });
  }
};

/** ---------- SERVICES (con subtipos) ---------- **/

export const listServicesCtrl = async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from("services")
      .select(
        "id, name, price, duration_min, image_url, created_at, service_subtypes(id, name, price, duration_min)"
      )
      .order("name", { ascending: true });
    if (error) throw error;
    res.json({ ok: true, data });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e.message });
  }
};

export const createServiceCtrl = async (req: Request, res: Response) => {
  try {
    const { name, price, duration_min, image_url, subtypes } = req.body || {};
    if (!name || !duration_min || price == null) {
      return res
        .status(400)
        .json({ ok: false, error: "name/price/duration_min requeridos" });
    }

    // 1) crea servicio
    const { data: svc, error: insErr } = await supabase
      .from("services")
      .insert({ name, price, duration_min, image_url: image_url ?? null })
      .select("id")
      .single();
    if (insErr) throw insErr;

    // 2) subtipos opcionales
    if (Array.isArray(subtypes) && subtypes.length > 0) {
      const rows = subtypes.map((s: any) => ({
        service_id: svc.id,
        name: s.name,
        duration_min: s.duration_min,
        price: s.price,
      }));
      const { error: stErr } = await supabase
        .from("service_subtypes")
        .insert(rows);
      if (stErr) throw stErr;
    }

    res.status(201).json({ ok: true, id: svc.id });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e.message });
  }
};

export const updateServiceCtrl = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const patch = (({ name, price, duration_min, image_url }) => ({
      name,
      price,
      duration_min,
      image_url,
    }))(req.body || {});

    const { error } = await supabase
      .from("services")
      .update(patch)
      .eq("id", id);
    if (error) throw error;

    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e.message });
  }
};

export const deleteServiceCtrl = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Borra subtipos primero (FK on delete cascade también valdría si la pusiste)
    await supabase.from("service_subtypes").delete().eq("service_id", id);

    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) throw error;

    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ ok: false, error: e.message });
  }
};

/** Helpers */
function getDayRange(dateStr: string) {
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
export const dailyReportCtrl = async (req: Request, res: Response) => {
  try {
    const dateStr = String(req.query.date || "");
    const { startISO, endISO } = getDayRange(dateStr);

    // Traemos las citas del día (no canceladas)
    const { data: appts, error: apErr } = await supabase
      .from("appointments")
      .select("id, specialist_id, price, duration_min, status")
      .gte("starts_at", startISO)
      .lt("starts_at", endISO)
      .neq("status", "canceled");

    if (apErr) throw apErr;

    // Agrupamos en memoria por especialista
    const groups = new Map<
      string,
      {
        specialist_id: string;
        count: number;
        total_amount: number;
        total_min: number;
      }
    >();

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
    let profs: any[] = [];
    if (ids.length) {
      const { data: pData, error: pErr } = await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", ids);
      if (pErr) throw pErr;
      profs = pData || [];
    }

    // emails (auth) — N consultas pero pequeño volumen en admin
    const out = await Promise.all(
      [...groups.values()].map(async (row) => {
        const prof = profs.find((p) => p.id === row.specialist_id);
        const { data: au } = await supabase.auth.admin.getUserById(
          row.specialist_id
        );
        return {
          specialist_id: row.specialist_id,
          name: prof?.display_name ?? null,
          email: au?.user?.email ?? null,
          count: row.count,
          total_amount: row.total_amount,
          total_min: row.total_min,
        };
      })
    );

    res.json({ ok: true, data: out });
  } catch (e: any) {
    res.status(400).json({ ok: false, error: e.message });
  }
};

/** ============ HORARIOS: /admin/schedules ============ */
/** Rango de día (UTC). Ajusta a tu TZ si lo prefieres. */

export const dailySchedulesCtrl = async (req: Request, res: Response) => {
  try {
    const dateStr = String(req.query.date || "");
    const { startISO, endISO, weekday0to6 } = getDayRange(dateStr);

    // Técnicos (y admin como técnico)
    const { data: techs, error: tErr } = await supabase
      .from("profiles")
      .select("id, display_name, role")
      .in("role", ["tecnico", "admin"])
      .order("display_name", { ascending: true });
    if (tErr) throw tErr;

    // --- HORARIOS (no romper si la tabla/columnas no existen) ---
    let hours: Array<{
      specialist_id: string;
      weekday: number;
      start_time: string;
      end_time: string;
    }> = [];
    try {
      const hq = await supabase
        .from("business_hours")
        .select("specialist_id, weekday, start_time, end_time")
        .eq("weekday", weekday0to6);

      if (hq.error) {
        // No rompas el endpoint por esto: deja hours vacío
        // console.warn("business_hours error:", hq.error.message);
      } else {
        hours = hq.data || [];
      }
    } catch {
      // Ignora por completo si la tabla no existe todavía
      hours = [];
    }

    // Citas del día (no canceladas)
    const { data: appts, error: aErr } = await supabase
      .from("appointments")
      .select(
        "id, specialist_id, service_id, client_id, starts_at, ends_at, price, status"
      )
      .gte("starts_at", startISO)
      .lt("starts_at", endISO)
      .neq("status", "canceled");
    if (aErr) throw aErr;

    // Nombres de servicios
    const svcIds = Array.from(
      new Set((appts || []).map((a) => a.service_id))
    ).filter(Boolean);
    let svcMap = new Map<string, string>();
    if (svcIds.length) {
      const { data: sData, error: sErr } = await supabase
        .from("services")
        .select("id, name")
        .in("id", svcIds as string[]);
      if (!sErr && sData)
        svcMap = new Map(sData.map((s) => [s.id as string, s.name as string]));
    }

    const data = (techs || []).map((t) => {
      // horas del técnico t
      const h = hours
        .filter((x) => x.specialist_id === t.id)
        .map((x) => ({ start: x.start_time, end: x.end_time }));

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

      const total_amount = items.reduce(
        (acc, it) => acc + Number(it.price || 0),
        0
      );

      return {
        specialist: { id: t.id, name: t.display_name, role: t.role },
        hours: h, // [] si no hay tabla/filas
        appointments: items,
        total_amount,
      };
    });

    res.json({ ok: true, data });
  } catch (e: any) {
    res.status(400).json({ ok: false, error: e.message });
  }
};

export const listSubtypesAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const { serviceId } = req.params;

    const { data, error } = await supabase
      .from("service_subtypes")
      .select("id, name, duration_min, price")
      .eq("service_id", serviceId)
      .order("name", { ascending: true });

    if (error) throw error;
    res.json({ ok: true, data });
  }
);

// POST /admin/services/:serviceId/subtypes
export const upsertSubtypesAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const serviceId = String(req.params.serviceId);

    // esperamos { subtypes: [{id?, name, duration_min, price}, ...] }
    const input = Array.isArray(req.body?.subtypes) ? req.body.subtypes : [];

    // normaliza: quita id si viene falsy, y añade service_id
    const rows = input.map((x: any) => {
      const id =
        typeof x.id === "string" && x.id.trim() ? x.id.trim() : undefined;
      return {
        ...(id ? { id } : {}), // <-- no enviar id:null
        service_id: serviceId,
        name: String(x.name || "").trim(),
        duration_min: Number(x.duration_min || 0),
        price: Number(x.price || 0),
      };
    });

    // valida rápidamente
    if (
      rows.length === 0 ||
      rows.some((r: any) => !r.name || r.duration_min <= 0 || r.price < 0)
    ) {
      return res
        .status(400)
        .json({ ok: false, error: "Datos de subtipos inválidos" });
    }

    // upsert por id; los que no tienen id se insertan con default
    const { data, error } = await supabase
      .from("service_subtypes")
      .upsert(rows, { onConflict: "id" }) // si trae id, actualiza; si no, inserta
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      return res.status(500).json({ ok: false, error: error.message });
    }

    res.json({ ok: true, data });
  }
);

export const deleteSubtypeAdmin = asyncHandler(
  async (req: Request, res: Response) => {
    const { serviceId, subtypeId } = req.params;
    const { error } = await supabase
      .from("service_subtypes")
      .delete()
      .eq("id", subtypeId)
      .eq("service_id", serviceId);

    if (error) throw error;
    res.json({ ok: true });
  }
);
