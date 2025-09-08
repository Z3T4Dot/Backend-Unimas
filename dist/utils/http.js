"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWithTimeout = getWithTimeout;
async function getWithTimeout(url, opts = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? 8000);
    const start = Date.now();
    try {
        const res = await fetch(url, {
            method: "GET",
            headers: opts.headers,
            signal: controller.signal,
        });
        const ms = Date.now() - start;
        let data = null;
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
            data = await res.json().catch(() => null);
        }
        else {
            data = await res.text().catch(() => null);
        }
        return { ok: res.ok, status: res.status, ms, data };
    }
    finally {
        clearTimeout(timeout);
    }
}
//# sourceMappingURL=http.js.map