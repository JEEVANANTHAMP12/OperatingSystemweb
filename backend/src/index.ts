import { createApp } from "./app";
import { config } from "./config";

const app = createApp();

const port = config.port;
app.listen(port, "0.0.0.0", () => {
  console.log(`API listening on http://localhost:${port}/api`);
  console.log(`CORS origins: ${config.corsOrigins.join(", ")}`);
});
