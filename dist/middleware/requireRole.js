"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRole = requireRole;
const supabase_client_1 = require("../services/supabase.client");
function requireRole(roles) {
    return async (req, res, next) => {
        const userId = req?.auth?.user?.id;
        if (!userId)
            return res.status(401).json({ ok: false, error: "No auth" });
        const { data, error } = await supabase_client_1.supabase
            .from("profiles")
            .select("role")
            .eq("id", userId)
            .single();
        if (error)
            return res.status(500).json({ ok: false, error: error.message });
        if (!data || !roles.includes(data.role))
            return res.status(403).json({ ok: false, error: "Forbidden" });
        next();
    };
}
//# sourceMappingURL=requireRole.js.map