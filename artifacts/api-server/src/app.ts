import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

// Serve the fellowship-exam SPA for /admin/* routes.
// In development the Vite dev server handles this separately; here we serve
// the pre-built static output so that hard-refreshes work in production.
const examDist = path.join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../fellowship-exam/dist/public",
);
if (fs.existsSync(examDist)) {
  // Static assets (JS/CSS/images)
  app.use("/admin", express.static(examDist, { index: false }));
  // SPA fallback — every /admin/* path that isn't a static file gets index.html
  app.use("/admin", (_req, res) => {
    res.sendFile(path.join(examDist, "index.html"));
  });
}

export default app;
