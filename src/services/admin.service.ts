import { supabase } from "./supabase.client";

/* =========================
   Tipos locales (ligeros)
========================= */

type UUID = string;

type Role = "cliente" | "tecnico" | "admin"; // ajusta si tienes más

export type ServiceRow = {
  id: UUID;
  name: string;
  duration_min: number;
  price: number;
  active: boolean | null;
  image_url: string | null;
};

type ServiceInsert = Omit<ServiceRow, "id">;

type ProfileBase = {
  id: UUID;
  display_name: string | null;
  role: Role | null;
  phone: string | null;
  created_at: string; // ISO
};

type UserListRow = {
  id: UUID;
  display_name: string | null;
  role: Role | null;
  phone: string | null;
  created_at: string;
  email: string | null;
};

type AppointmentStatus = "scheduled" | "completed" | "canceled" | string;

type AppointmentWithServiceAndClient = {
  id: UUID;
  starts_at: string; // ISO
  ends_at: string; // ISO
  status: AppointmentStatus;
  price: number | null;
  service: { name: string | null } | null;
  client: { display_name: string | null; id: UUID } | null;
};

type AppointmentWithSpecialist = {
  id: UUID;
  specialist_id: UUID;
  status: AppointmentStatus;
  price: number | null;
  specialist: { display_name: string | null } | null;
};

type TopClientRow = {
  client_id: UUID;
  name: string;
  email: string | null;
  total: number;
  count: number;
};

/* =========================
   Servicios
========================= */

export async function listServices() {
  const { data, error } = await supabase
    .from("services")
    .select("id, name, duration_min, price, active, image_url")
    .order("name", { ascending: true })
    .returns<ServiceRow[]>();
  if (error) throw error;
  return data ?? [];
}

export async function createService(body: Partial<ServiceInsert>) {
  const {
    name,
    duration_min,
    price,
    active = true,
    image_url = null,
  } = body || {};
  const payload: ServiceInsert = {
    // validaciones mínimas (evitan undefined)
    name: String(name ?? ""),
    duration_min: Number(duration_min ?? 0),
    price: Number(price ?? 0),
    active: Boolean(active),
    image_url: image_url ?? null,
  };
  const { data, error } = await supabase
    .from("services")
    .insert(payload)
    .select()
    .single()
    .returns<ServiceRow>();
  if (error) throw error;
  return data;
}

export async function updateService(id: UUID, body: Partial<ServiceInsert>) {
  const payload: Partial<ServiceInsert> = {};
  (["name", "duration_min", "price", "active", "image_url"] as const).forEach(
    (k) => {
      if (body[k] !== undefined) (payload as any)[k] = body[k];
    }
  );

  const { data, error } = await supabase
    .from("services")
    .update(payload)
    .eq("id", id)
    .select()
    .single()
    .returns<ServiceRow>();
  if (error) throw error;
  return data;
}

export async function deleteService(id: UUID) {
  const { error } = await supabase.from("services").delete().eq("id", id);
  if (error) throw error;
}

/* =========================
   Usuarios (roles)
========================= */

export async function listUsers(role?: Role) {
  // Nota: el join a auth.users necesita permisos adecuados (service role).
  // El alias 'auth' contendrá { email } si el inner join encuentra registro.
  type Row = ProfileBase & { auth: { email: string | null } | null };

  let q = supabase
    .from("profiles")
    .select(
      "id, display_name, role, phone, created_at, auth:auth.users!inner(email)"
    );

  if (role) q = q.eq("role", role);

  const { data, error } = await q
    .order("display_name", { ascending: true })
    .returns<Row[]>();
  if (error) throw error;

  const normalized: UserListRow[] = (data ?? []).map((r) => ({
    id: r.id,
    display_name: r.display_name,
    role: r.role,
    phone: r.phone,
    created_at: r.created_at,
    email: r.auth?.email ?? null,
  }));

  return normalized;
}

export async function updateUserRole(userId: UUID, role: Role) {
  const allowed: Role[] = ["cliente", "tecnico", "admin"];
  if (!allowed.includes(role)) throw new Error("Rol inválido");

  type Row = Pick<ProfileBase, "id" | "display_name" | "role">;

  const { data, error } = await supabase
    .from("profiles")
    .update({ role })
    .eq("id", userId)
    .select("id, display_name, role")
    .single()
    .returns<Row>();
  if (error) throw error;
  return data;
}

/* =========================
   Reportes
========================= */

function dayRange(dateISO: string) {
  // YYYY-MM-DD → [start,end) en UTC
  const start = new Date(`${dateISO}T00:00:00.000Z`);
  const end = new Date(`${dateISO}T00:00:00.000Z`);
  end.setUTCDate(end.getUTCDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export async function workerDailySchedule(workerId: UUID, dateISO: string) {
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
    .order("starts_at", { ascending: true })
    .returns<AppointmentWithServiceAndClient[]>();

  if (error) throw error;
  return data ?? [];
}

export async function workersDailyTotals(dateISO: string) {
  const { start, end } = dayRange(dateISO);

  const { data, error } = await supabase
    .from("appointments")
    .select(
      `
      id, specialist_id, status, price,
      specialist:profiles!appointments_specialist_id_fkey(display_name)
    `
    )
    .gte("starts_at", start)
    .lt("starts_at", end)
    .returns<AppointmentWithSpecialist[]>();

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
    if (!map.has(key)) {
      map.set(key, {
        specialist_id: key,
        specialist_name: name,
        scheduled: 0,
        completed: 0,
      });
    }
    const row = map.get(key)!;
    const price = Number(a.price ?? 0);
    if (a.status === "completed") row.completed += price;
    else if (a.status === "scheduled") row.scheduled += price;
  }

  return Array.from(map.values()).sort((a, b) => b.completed - a.completed);
}

export async function workerTopClients(
  workerId: UUID,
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
    .lt("starts_at", new Date(`${toISO}T00:00:00.000Z`).toISOString())
    .returns<
      {
        id: UUID;
        client_id: UUID;
        price: number | null;
        client: { display_name: string | null; email: string | null } | null;
      }[]
    >();

  if (error) throw error;

  const map = new Map<string, TopClientRow>();

  for (const a of data ?? []) {
    const id = a.client_id;
    const name = a.client?.display_name ?? "—";
    const email = a.client?.email ?? null;

    if (!map.has(id)) {
      map.set(id, { client_id: id, name, email, total: 0, count: 0 });
    }
    const row = map.get(id)!;
    row.total += Number(a.price ?? 0);
    row.count += 1;
  }

  return Array.from(map.values())
    .sort((a, b) => b.total - a.total || b.count - a.count)
    .slice(0, limit);
}
