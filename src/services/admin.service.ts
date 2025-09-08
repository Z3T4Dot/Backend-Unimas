import { supabase } from "./supabase.client";

// ===== Servicios =====
export async function listServices() {
  const { data, error } = await supabase
    .from("services")
    .select("id, name, duration_min, price, active, image_url")
    .order("name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function createService(body: any) {
  const { name, duration_min, price, active = true, image_url } = body || {};
  const payload = { name, duration_min, price, active, image_url };
  const { data, error } = await supabase
    .from("services")
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateService(id: string, body: any) {
  const payload: any = {};
  ["name", "duration_min", "price", "active", "image_url"].forEach((k) => {
    if (body[k] !== undefined) payload[k] = body[k];
  });
  const { data, error } = await supabase
    .from("services")
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteService(id: string) {
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) throw error;
}

// ===== Usuarios (roles) =====
export async function listUsers(role?: string) {
  let q = supabase
    .from("profiles")
    .select(
      "id, display_name, role, phone, created_at, auth:auth.users!inner(email)"
    );
  if (role) q = q.eq("role", role);
  const { data, error } = await q.order("display_name", { ascending: true });
  if (error) throw error;
  // normalizar email
  return (data ?? []).map((r: any) => ({
    id: r.id,
    display_name: r.display_name,
    role: r.role,
    phone: r.phone,
    created_at: r.created_at,
    email: r.auth?.email ?? null,
  }));
}

export async function updateUserRole(userId: string, role: string) {
  const allowed = ["cliente", "tecnico", "admin"];
  if (!allowed.includes(role)) throw new Error("Rol inválido");
  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("id, display_name, role")
    .single();
  if (error) throw error;
  return data;
}

// ===== Reportes =====
function dayRange(dateISO: string) {
  // YYYY-MM-DD → [start,end)
  const start = new Date(`${dateISO}T00:00:00.000Z`);
  const end = new Date(`${dateISO}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function workerDailySchedule(workerId: string, dateISO: string) {
  const { start, end } = dayRange(dateISO);
  const { data, error } = await supabase
    .from("appointments")
    .select(
      `
      id, starts_at, ends_at, status, price,
      service:services(name),
      client:profiles!appointments_client_id_fkey(display_name, id)
    `
    )
    .eq("specialist_id", workerId)
    .gte("starts_at", start)
    .lt("starts_at", end)
    .order("starts_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function workersDailyTotals(dateISO: string) {
  const { start, end } = dayRange(dateISO);

  // Traemos todas y sumamos en Node (para evitar crear funciones SQL)
  const { data, error } = await supabase
    .from("appointments")
    .select(
      `
      id, specialist_id, status, price,
      specialist:profiles!appointments_specialist_id_fkey(display_name)
    `
    )
    .gte("starts_at", start)
    .lt("starts_at", end);

  if (error) throw error;

  const map = new Map<
    string,
    {
      specialist_id: string;
      specialist_name: string;
      scheduled: number;
      completed: number;
    }
  >();
  for (const a of data ?? []) {
    const key = a.specialist_id;
    const name = a.specialist?.display_name ?? "—";
    if (!map.has(key))
      map.set(key, {
        specialist_id: key,
        specialist_name: name,
        scheduled: 0,
        completed: 0,
      });
    const row = map.get(key)!;
    const price = Number(a.price || 0);
    if (a.status === "completed") row.completed += price;
    else if (a.status === "scheduled") row.scheduled += price;
  }
  // salida ordenada por completed desc
  return Array.from(map.values()).sort((a, b) => b.completed - a.completed);
}

export async function workerTopClients(
  workerId: string,
  fromISO: string,
  toISO: string,
  limit = 10
) {
  const { data, error } = await supabase
    .from("appointments")
    .select(
      `
      id, client_id, price,
      client:profiles!appointments_client_id_fkey(display_name, email)
    `
    )
    .eq("specialist_id", workerId)
    .gte("starts_at", new Date(`${fromISO}T00:00:00.000Z`).toISOString())
    .lt("starts_at", new Date(`${toISO}T00:00:00.000Z`).toISOString());

  if (error) throw error;

  const map = new Map<
    string,
    {
      client_id: string;
      name: string;
      email: string | null;
      total: number;
      count: number;
    }
  >();
  for (const a of data ?? []) {
    const id = a.client_id;
    const name = a.client?.display_name ?? "—";
    const email = a.client?.email ?? null;
    if (!map.has(id))
      map.set(id, { client_id: id, name, email, total: 0, count: 0 });
    const row = map.get(id)!;
    row.total += Number(a.price || 0);
    row.count += 1;
  }

  return Array.from(map.values())
    .sort((a, b) => b.total - a.total || b.count - a.count)
    .slice(0, limit);
}
