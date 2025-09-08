import { app } from "./app";
import { env } from "./config/env";
import cors from "cors";

app.listen(env.PORT, () => {
  console.log(`API listening on: ${env.PORT}`);
});
