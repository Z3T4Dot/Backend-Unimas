"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUser = exports.login = void 0;
const asyncHandler_1 = require("../utils/asyncHandler");
const auth_service_1 = require("../services/auth.service");
const supabase_client_1 = require("../services/supabase.client");
const user_service_1 = require("../services/user.service");
exports.login = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
        return res
            .status(400)
            .json({ ok: false, error: "email/password requeridos" });
    }
    const out = (await (0, auth_service_1.loginWithPasswordSvc)(String(email), String(password)));
    const userId = out?.user?.id;
    if (!userId) {
        return res.status(401).json({ ok: false, error: "Credenciales inválidas" });
    }
    // Verificación de suspensión (si la columna existe)
    const profResp = await supabase_client_1.supabase
        .from("profiles")
        .select("suspended_until")
        .eq("id", userId)
        .single();
    if (profResp.error) {
        // si la columna aún no existe, no bloqueamos el login; log y seguimos
        if (!/suspended_until/.test(profResp.error.message)) {
            return res.status(500).json({ ok: false, error: profResp.error.message });
        }
    }
    else {
        const until = profResp.data?.suspended_until
            ? new Date(profResp.data.suspended_until)
            : null;
        if (until && until.getTime() > Date.now()) {
            return res.status(403).json({
                ok: false,
                code: "SUSPENDED",
                error: "Tu cuenta está suspendida. Inténtalo el próximo mes.",
                suspended_until: profResp.data.suspended_until,
            });
        }
    }
    return res.json({ ok: true, ...out });
});
exports.createUser = (0, asyncHandler_1.asyncHandler)(async (req, res) => {
    const payload = user_service_1.CreateUserInput.parse(req.body);
    const user = await (0, user_service_1.createUserSvc)(payload);
    res.json({ ok: true, user });
});
//# sourceMappingURL=auth.controller.js.map