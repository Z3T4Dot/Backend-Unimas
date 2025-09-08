"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listSpecialistsSvc = listSpecialistsSvc;
const supabase_client_1 = require("./supabase.client");
async function listSpecialistsSvc() {
    const prof = await supabase_client_1.supabase.from("profiles").select("id, role, display_name, phone").eq("role", "tecnico");
    if (prof.error)
        throw new Error(prof.error.message);
    const rows = prof.data || [];
    const items = await Promise.all(rows.map(async (p) => {
        const r = await supabase_client_1.supabase.auth.admin.getUserById(p.id);
        return {
            id: p.id,
            display_name: p.display_name ?? null,
            phone: p.phone ?? null,
            role: p.role,
            email: r.data.user?.email ?? null,
            avatar_url: r.data.user?.user_metadata?.avatar_url ?? null, // ← aquí
        };
    }));
    return items;
}
//# sourceMappingURL=specialist.service.js.map