// src/services/health.service.ts

import { getWithTimeout } from "../utils/http";

export async function checkExternalApi(url: string) {
  const result = await getWithTimeout(url, { timeoutMs: 5000, headers: { "user-agent": "unimas-health" } });
  return {
    target: url,
    reachable: result.ok,
    status: result.status,
    latency_ms: result.ms,
    sample: typeof result.data === "string" ? result.data.slice(0, 160) : result.data,
  };
}
