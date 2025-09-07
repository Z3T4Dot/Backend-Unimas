import express from 'express'
import cors from "cors";
import routes from "./routes";
import { requestLogger } from "./middleware/requestLogger";
import { notFound, errorHandler } from "./middleware/error";

export const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.use("/", routes);

app.use(notFound);
app.use(errorHandler);
