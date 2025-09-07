import { env } from "../config/env";

export async function loginWithPasswordSvc(email: string, password: string) {
  const url = `${env.SUPABASE_URL}/auth/v1/token?grant_type=password`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();
  if (!res.ok) {
    const msg =
      (data && (data.error_description || data.error || data.message)) ||
      "Login failed";
    const err: any = new Error(msg);
    err.status = res.status;
    throw err;
  }

  // Devuelve access_token + user básico
  return {
    access_token: data.access_token as string,
    user: { id: data.user?.id as string, email: data.user?.email as string },
  };
}
