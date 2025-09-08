"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpError = void 0;
exports.loginWithPasswordSvc = loginWithPasswordSvc;
// src/services/auth.service.ts
const env_1 = require("../config/env");
/** Error HTTP con status tipado */
class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
        this.name = "HttpError";
    }
}
exports.HttpError = HttpError;
/** Lee JSON de forma segura (evita throw si no hay JSON válido) */
async function safeJson(res) {
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json"))
        return null;
    try {
        return (await res.json());
    }
    catch {
        return null;
    }
}
/** Extrae un mensaje de error válido desde cualquier payload */
function parseAuthError(data) {
    const d = data;
    return d?.error_description || d?.error || d?.message || "Login failed";
}
/** Type guard para éxito */
function isAuthSuccess(data) {
    return (!!data &&
        typeof data === "object" &&
        "access_token" in data);
}
/** Servicio: password grant contra Supabase Auth */
async function loginWithPasswordSvc(email, password) {
    const url = `${env_1.env.SUPABASE_URL}/auth/v1/token?grant_type=password`;
    const res = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            apikey: env_1.env.SUPABASE_SERVICE_ROLE_KEY, // ⚠️ solo usar en backend
        },
        body: JSON.stringify({ email, password }),
    });
    const data = await safeJson(res);
    if (!res.ok) {
        // Mensaje claro sin acceder a propiedades de "unknown"
        const msg = parseAuthError(data);
        throw new HttpError(res.status, msg);
    }
    if (!isAuthSuccess(data)) {
        // Respuesta inesperada del Auth endpoint
        throw new HttpError(500, "Malformed auth response");
    }
    const uid = typeof data.user?.id === "string" ? data.user.id : "";
    const uemail = typeof data.user?.email === "string" || data.user?.email === null
        ? data.user?.email ?? null
        : null;
    return {
        access_token: data.access_token,
        user: { id: uid, email: uemail },
    };
}
//# sourceMappingURL=auth.service.js.map