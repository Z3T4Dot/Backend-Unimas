"use strict";
// src/services/health.service.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkExternalApi = checkExternalApi;
const http_1 = require("../utils/http");
async function checkExternalApi(url) {
    const result = await (0, http_1.getWithTimeout)(url, { timeoutMs: 5000, headers: { "user-agent": "unimas-health" } });
    return {
        target: url,
        reachable: result.ok,
        status: result.status,
        latency_ms: result.ms,
        sample: typeof result.data === "string" ? result.data.slice(0, 160) : result.data,
    };
}
//# sourceMappingURL=health.service.js.map