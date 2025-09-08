import { app } from "./app";
import { env } from "./config/env";
import cors from "cors";

app.use(cors({
  origin: (process.env.CORS_ORIGINS || "https://frontend-unimas-production.up.railway.app").split(","),
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "api-key"],
}));

app.listen(env.PORT, () => {
  console.log(`API listening on: ${env.PORT}`);
});
