import { supabase } from "../services/supabase.client";

export async function listServicesBySpecialistSvc(specialistId: string) {
  // servicios asignados al especialista
  const map = await supabase
    .from("specialist_services")
    .select("service_id")
    .eq("specialist_id", specialistId);

  if (map.error) throw new Error(map.error.message);
  const ids = (map.data || []).map((m: any) => m.service_id);
  if (!ids.length) return [];

  const { data: services, error } = await supabase
    .from("services")
    .select("id, name, duration_min, price, active")
    .in("id", ids)
    .eq("active", true)
    .order("name");

  if (error) throw new Error(error.message);

  // cargar subtipos para esos servicios
  const { data: subs, error: e2 } = await supabase
    .from("service_subtypes")
    .select("id, service_id, name, duration_min, price, active")
    .in("service_id", ids)
    .eq("active", true)
    .order("name");

  if (e2) throw new Error(e2.message);

  const byService = new Map<string, any[]>();
  (subs || []).forEach((st: any) => {
    if (!byService.has(st.service_id)) byService.set(st.service_id, []);
    byService.get(st.service_id)!.push(st);
  });

  return (services || []).map((s: any) => ({
    ...s,
    subtypes: byService.get(s.id) || [],
  }));
}

// NEW: util para obtener duración/precio efectivo (subtipo > servicio)
export async function getEffectiveDurationAndPrice(
  serviceId: string,
  subtypeId?: string
) {
  if (subtypeId) {
    const { data, error } = await supabase
      .from("service_subtypes")
      .select("duration_min, price")
      .eq("id", subtypeId)
      .single();
    if (error) throw new Error(error.message);
    return { duration_min: data!.duration_min, price: data!.price };
  }
  const { data, error } = await supabase
    .from("services")
    .select("duration_min, price")
    .eq("id", serviceId)
    .single();
  if (error) throw new Error(error.message);
  return { duration_min: data!.duration_min, price: data!.price };
}
