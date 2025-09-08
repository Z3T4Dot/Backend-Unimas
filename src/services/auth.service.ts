// src/services/auth.service.ts
import { env } from "../config/env";

/** -----------------------
 *  Tipos de respuesta Auth
 *  ----------------------*/
type SupabaseAuthSuccess = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string | null;
  user?: { id?: string; email?: string | null } | null;
};

type SupabaseAuthError = {
  error?: string;
  error_description?: string;
  message?: string;
};

/** Resultado que expondrá tu servicio */
export type LoginResult = {
  access_token: string;
  user: { id: string; email: string | null };
};

/** Error HTTP con status tipado */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

/** Lee JSON de forma segura (evita throw si no hay JSON válido) */
async function safeJson<T = unknown>(res: Response): Promise<T | null> {
  const ct = res.headers.get("content-type") || "";
  if (!ct.includes("application/json")) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Extrae un mensaje de error válido desde cualquier payload */
function parseAuthError(data: unknown): string {
  const d = data as SupabaseAuthError | null;
  return d?.error_description || d?.error || d?.message || "Login failed";
}

/** Type guard para éxito */
function isAuthSuccess(data: unknown): data is SupabaseAuthSuccess {
  return (
    !!data &&
    typeof data === "object" &&
    "access_token" in (data as Record<string, unknown>)
  );
}

/** Servicio: password grant contra Supabase Auth */
export async function loginWithPasswordSvc(
  email: string,
  password: string
): Promise<LoginResult> {
  const url = `${env.SUPABASE_URL}/auth/v1/token?grant_type=password`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: env.SUPABASE_SERVICE_ROLE_KEY, // ⚠️ solo usar en backend
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await safeJson<SupabaseAuthSuccess | SupabaseAuthError>(res);

  if (!res.ok) {
    // Mensaje claro sin acceder a propiedades de "unknown"
    const msg = parseAuthError(data);
    throw new HttpError(res.status, msg);
  }

  if (!isAuthSuccess(data)) {
    // Respuesta inesperada del Auth endpoint
    throw new HttpError(500, "Malformed auth response");
  }

  const uid = typeof data.user?.id === "string" ? data.user!.id : "";
  const uemail =
    typeof data.user?.email === "string" || data.user?.email === null
      ? data.user?.email ?? null
      : null;

  return {
    access_token: data.access_token,
    user: { id: uid, email: uemail },
  };
}
