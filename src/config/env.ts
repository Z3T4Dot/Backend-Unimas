export const env = {
  PORT: Number(process.env.PORT || 4000),
  SUPABASE_URL: process.env.SUPABASE_URL ?? "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  API_KEY: process.env.API_KEY ?? "",               // para proteger rutas (opcional)
  EXTERNAL_API_URL: process.env.EXTERNAL_API_URL ?? "https://api.github.com",
};

["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"].forEach((k) => {
  if (!(env as any)[k]) {
    console.warn(`[env] Falta variable ${k}`);
  }
});
