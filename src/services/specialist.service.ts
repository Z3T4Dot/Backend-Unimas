import { supabase } from "./supabase.client";

export async function listSpecialistsSvc() {
  const prof = await supabase.from("profiles").select("id, role, display_name, phone").eq("role", "admin", "tecnico");
  if (prof.error) throw new Error(prof.error.message);
  const rows = prof.data || [];

  const items = await Promise.all(
    rows.map(async (p: any) => {
      const r = await supabase.auth.admin.getUserById(p.id);
      return {
        id: p.id,
        display_name: p.display_name ?? null,
        phone: p.phone ?? null,
        role: p.role,
        email: r.data.user?.email ?? null,
        avatar_url: (r.data.user?.user_metadata as any)?.avatar_url ?? null, // ← aquí
      };
    })
  );
  return items;
}
