import { z } from "zod";
import { supabase } from "./supabase.client";

const CreateSchema = z.object({
  client_id: z.string().uuid(),
  specialist_id: z.string().uuid(),
  service_id: z.string().uuid(),
  starts_at: z.string().datetime(),
  price: z.number().optional(),
  notes: z.string().optional(),
});
const RescheduleSchema = z.object({
  id: z.string().uuid(),
  new_starts_at: z.string().datetime(),
});

function addMinutes(d: Date, m: number) { return new Date(d.getTime() + m * 60000); }
const iso = (d: Date) => d.toISOString();

export async function listAppointmentsSvc(params: { scope?: "mine" | "tech" | "all"; from?: string; to?: string; userId?: string }) {
  let q = supabase.from("appointments").select("*, services(name, duration_min, price)").order("starts_at");
  if (params.from) q = q.gte("starts_at", params.from);
  if (params.to) q = q.lte("starts_at", params.to);
  if (params.scope === "tech" && params.userId) q = q.eq("specialist_id", params.userId);
  else if (params.scope === "mine" && params.userId) q = q.eq("client_id", params.userId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}

export async function createAppointmentSvc(input: z.infer<typeof CreateSchema>) {
  const payload = CreateSchema.parse(input);
  const svc = await supabase.from("services").select("duration_min, price").eq("id", payload.service_id).single();
  if (svc.error || !svc.data) throw new Error("Servicio no encontrado");
  const starts = new Date(payload.starts_at);
  const ends = addMinutes(starts, svc.data.duration_min);

  const { data, error } = await supabase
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

  if (error) throw new Error(error.message); // incluye solapamiento
  return data;
}

export async function rescheduleAppointmentSvc(input: z.infer<typeof RescheduleSchema>) {
  const { id, new_starts_at } = RescheduleSchema.parse(input);

  const appt = await supabase.from("appointments").select("service_id").eq("id", id).single();
  if (appt.error || !appt.data) throw new Error("Cita no encontrada");

  const svc = await supabase.from("services").select("duration_min").eq("id", appt.data.service_id).single();
  if (svc.error || !svc.data) throw new Error("Servicio inválido");

  const starts = new Date(new_starts_at);
  const ends = addMinutes(starts, svc.data.duration_min);

  const { data, error } = await supabase
    .from("appointments")
    .update({ starts_at: iso(starts), ends_at: iso(ends), status: "rescheduled" })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function cancelAppointmentSvc(id: string) {
  const { data, error } = await supabase
    .from("appointments")
    .update({ status: "cancelled" })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

/** Disponibilidad por día */
export async function getAvailabilitySvc(params: { date: string; specialistId: string; serviceId: string; step?: number }) {
  const step = Math.max(5, Number(params.step ?? 15));
  const svc = await supabase.from("services").select("duration_min").eq("id", params.serviceId).single();
  if (svc.error || !svc.data) throw new Error("Servicio inválido");

  const holiday = await supabase
    .from("holidays")
    .select("id")
    .or(`specialist_id.eq.${params.specialistId},specialist_id.is.null`)
    .eq("day", params.date)
    .maybeSingle();
  if (holiday.data) return [];

  const d = new Date(`${params.date}T00:00:00`);
  const weekday = d.getUTCDay();

  let bh = await supabase
    .from("business_hours")
    .select("open_time, close_time")
    .eq("weekday", weekday)
    .eq("active", true)
    .eq("specialist_id", params.specialistId)
    .maybeSingle();

  if (!bh.data) {
    bh = await supabase
      .from("business_hours")
      .select("open_time, close_time")
      .eq("weekday", weekday)
      .eq("active", true)
      .is("specialist_id", null)
      .maybeSingle();
  }
  if (!bh.data) return [];

  const dayStart = new Date(`${params.date}T00:00:00Z`);
  const dayEnd = new Date(`${params.date}T23:59:59Z`);
  const appts = await supabase
    .from("appointments")
    .select("starts_at, ends_at, status")
    .eq("specialist_id", params.specialistId)
    .gte("starts_at", dayStart.toISOString())
    .lte("starts_at", dayEnd.toISOString())
    .in("status", ["scheduled", "rescheduled"]);
  if (appts.error) throw new Error(appts.error.message);

  const toMin = (t: string) => {
    const [hh, mm] = t.split(":").map(Number);
    return hh * 60 + (mm || 0);
  };
  const openM = toMin(bh.data.open_time as unknown as string);
  const closeM = toMin(bh.data.close_time as unknown as string);

  const busy: Array<[number, number]> = (appts.data ?? []).map((a) => {
    const s = new Date(a.starts_at);
    const e = new Date(a.ends_at);
    return [s.getUTCHours() * 60 + s.getUTCMinutes(), e.getUTCHours() * 60 + e.getUTCMinutes()];
  });

  const dur = svc.data.duration_min;
  const slots: string[] = [];
  for (let start = openM; start + dur <= closeM; start += step) {
    const end = start + dur;
    const overlaps = busy.some(([bS, bE]) => !(end <= bS || start >= bE));
    if (!overlaps) {
      const hh = String(Math.floor(start / 60)).padStart(2, "0");
      const mm = String(start % 60).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}
