import express from "express";
import cors from "cors";
import routes from "./routes";
import { requestLogger } from "./middleware/requestLogger";
import { notFound, errorHandler } from "./middleware/error";

export const app = express();

app.use(
  cors({
    origin: (
      process.env.CORS_ORIGINS ||
      "https://frontend-unimas-production.up.railway.app"
    ).split(","),
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "api-key"],
  })
);

app.use(express.json());
app.use(requestLogger);

app.use("/", routes);

app.use(notFound);
app.use(errorHandler);
