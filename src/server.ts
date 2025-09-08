import { app } from "./app";
import { env } from "./config/env";

const port = Number(env.PORT) || 4000;   // 👈 Asegura número
const host = "0.0.0.0";                  // 👈 Escucha en todas las interfaces (Railway)

app.listen(port, host, () => {
  console.log(`API listening on http://${host}:${port}`);
});
