"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireNotSuspended = requireNotSuspended;
const supabase_client_1 = require("../services/supabase.client");
async function requireNotSuspended(req, res, next) {
    const userId = req.auth?.user?.id;
    if (!userId)
        return res.status(401).json({ ok: false, error: "No auth" });
    const { data, error } = await supabase_client_1.supabase
        .from("profiles")
        .select("suspended_until")
        .eq("id", userId)
        .single();
    if (error)
        return res.status(500).json({ ok: false, error: error.message });
    if (data?.suspended_until &&
        new Date(data.suspended_until).getTime() > Date.now()) {
        return res.status(403).json({
            ok: false,
            code: "SUSPENDED",
            error: "Tu cuenta está suspendida temporalmente.",
            suspended_until: data.suspended_until,
        });
    }
    next();
}
//# sourceMappingURL=requireNotSuspended.js.map