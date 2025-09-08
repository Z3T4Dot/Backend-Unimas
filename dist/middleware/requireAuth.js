"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireAuth = requireAuth;
const supabase_client_1 = require("../services/supabase.client");
async function requireAuth(req, res, next) {
    const auth = (req.headers["authorization"] || "");
    if (!auth.startsWith("Bearer ")) {
        return res.status(401).json({ ok: false, error: "No auth" });
    }
    const token = auth.slice(7).trim();
    try {
        const { data, error } = await supabase_client_1.supabase.auth.getUser(token);
        if (error || !data?.user) {
            return res.status(401).json({ ok: false, error: "Invalid token" });
        }
        req.auth = { user: { id: data.user.id, email: data.user.email } };
        return next();
    }
    catch (e) {
        return res.status(401).json({ ok: false, error: "Invalid auth" });
    }
}
//# sourceMappingURL=requireAuth.js.map