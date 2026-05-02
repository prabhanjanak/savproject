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

// Redirect root to the admin panel
app.get("/", (_req, res) => {
  res.redirect(301, "/admin");
});

// Serve the fellowship-exam SPA under /admin.
// API routes mounted above at /api take priority.
const examDist = path.join(
  fileURLToPath(new URL(".", import.meta.url)),
  "../../fellowship-exam/dist/public",
);
if (fs.existsSync(examDist)) {
  // Static assets (JS/CSS/images/fonts)
  app.use("/admin", express.static(examDist, { index: false }));
  // SPA fallback — every /admin/* path that isn't a static file gets index.html
  app.use("/admin", (_req, res) => {
    res.sendFile(path.join(examDist, "index.html"));
  });
}

export default app;
