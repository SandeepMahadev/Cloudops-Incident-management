import mongoose from "mongoose";
import { getConfig } from "./config/env.js";
import { createApp } from "./app.js";
import { createMonitorService } from "./services/monitor.js";
import Incident from "./models/Incident.js";
import User from "./models/User.js";
import Monitor from "./models/Monitor.js";

try {
  const config = getConfig();
  await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([Incident.init(), User.init(), Monitor.init()]);
  const monitor = createMonitorService(config);
  const server = createApp(config, monitor).listen(config.port, () => {
    console.log(`CloudOps API listening on http://localhost:${config.port}`);
    monitor.start();
  });
  async function stop() {
    monitor.stop();
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  }
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}
