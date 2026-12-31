import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import { authController, publicUser } from "./controllers/auth.js";
import * as incidents from "./controllers/incidents.js";
import { authenticate, adminOnly } from "./middleware/auth.js";
import { asyncRoute as wrap, HttpError } from "./utils/errors.js";
import User from "./models/User.js";

export function createApp(config, monitor) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: "100kb" }));
  const auth = authenticate(config.jwtSecret);
  const accounts = authController(config.jwtSecret);
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many attempts; try again later" },
  });
  app.get("/api/health", (_req, res) => {
    const healthy = mongoose.connection.readyState === 1;
    res
      .status(healthy ? 200 : 503)
      .json({
        status: healthy ? "up" : "down",
        database: healthy ? "connected" : "disconnected",
      });
  });
  app.post("/api/auth/register", authLimit, wrap(accounts.register));
  app.post("/api/auth/login", authLimit, wrap(accounts.login));
  app.get("/api/auth/me", auth, (req, res) => res.json(publicUser(req.user)));
  app.get(
    "/api/users",
    auth,
    adminOnly,
    wrap(async (_req, res) =>
      res.json(
        await User.find().select("name email role").sort({ name: 1 }).lean(),
      ),
    ),
  );
  app.get("/api/dashboard", auth, wrap(incidents.stats));
  app.get("/api/incidents", auth, wrap(incidents.list));
  app.get("/api/incidents/export", auth, wrap(incidents.exportCsv));
  app.post("/api/incidents", auth, wrap(incidents.create));
  app.get("/api/incidents/:id", auth, wrap(incidents.detail));
  app.patch("/api/incidents/:id", auth, wrap(incidents.update));
  app.delete("/api/incidents/:id", auth, adminOnly, wrap(incidents.remove));
  app.get(
    "/api/monitors",
    auth,
    wrap(async (_req, res) => res.json(await monitor.list())),
  );
  app.post(
    "/api/monitors/check",
    auth,
    adminOnly,
    wrap(async (_req, res) => {
      if (!(await monitor.run()))
        throw new HttpError(409, "A health check is already running");
      res.json(await monitor.list());
    }),
  );
  app.use((_req, _res, next) => next(new HttpError(404, "Route not found")));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    let status = 500;
    let message = "Unexpected server error";
    if (err instanceof HttpError) {
      status = err.status;
      message = err.message;
    } else if (err.type === "entity.parse.failed") {
      status = 400;
      message = "Invalid JSON body";
    } else if (err.type === "entity.too.large") {
      status = 413;
      message = "Request body too large";
    } else if (
      err.type === "encoding.unsupported" ||
      err.type === "charset.unsupported"
    ) {
      status = 415;
      message = "Unsupported request encoding";
    } else if (err.code === 11000) {
      status = 409;
      message = "A record with this unique value already exists";
    } else if (
      err.name === "ValidationError" ||
      err.name === "CastError"
    ) {
      status = 400;
      message = "Invalid data";
    } else if (err.name === "VersionError") {
      status = 409;
      message = "Incident changed recently. Reload and try again.";
    }
    if (status >= 500) console.error(err);
    res.status(status).json({ message });
  });
  return app;
}
