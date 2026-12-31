import Monitor from "../models/Monitor.js";
import Incident from "../models/Incident.js";

export async function checkEndpoint(m, fetchImpl = fetch) {
  const start = performance.now();
  try {
    const response = await fetchImpl(m.url, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
    await response.body?.cancel();
    return {
      monitorId: m.id,
      name: m.name,
      status: response.ok ? "up" : "down",
      statusCode: response.status,
      latencyMs: Math.round(performance.now() - start),
      checkedAt: new Date(),
      message: response.ok ? "Healthy" : `HTTP ${response.status}`,
    };
  } catch {
    return {
      monitorId: m.id,
      name: m.name,
      status: "down",
      statusCode: null,
      latencyMs: null,
      checkedAt: new Date(),
      message: "Connection failed or timed out",
    };
  }
}
async function syncIncident(result) {
  const filter = { monitorId: result.monitorId, active: true };
  if (result.status === "down") {
    try {
      await Incident.updateOne(
        filter,
        {
          $setOnInsert: {
            monitorId: result.monitorId,
            active: true,
            createdAt: new Date(),
            updatedAt: new Date(),
            title: `${result.name} is unavailable`.slice(0, 120),
            description: `Automatic health check failed: ${result.message}`,
            priority: "Critical",
            category: "API",
            status: "Open",
            activity: [
              {
                actor: "Monitoring service",
                action: "Detected endpoint failure",
                at: new Date(),
              },
            ],
          },
        },
        {
          upsert: true,
          runValidators: true,
          timestamps: false,
          setDefaultsOnInsert: true,
        },
      );
    } catch (err) {
      if (err.code !== 11000) throw err;
    } // unique active monitor protects against duplicates
  } else {
    await Incident.updateOne(filter, {
      $set: { status: "Resolved", active: false, resolvedAt: new Date() },
      $inc: { __v: 1 },
      $push: {
        activity: {
          actor: "Monitoring service",
          action: "Endpoint recovered; automatically resolved",
          at: new Date(),
        },
      },
    });
  }
}
export function createMonitorService(config) {
  let running = false,
    timer;
  async function run() {
    if (running) return false;
    running = true;
    try {
      for (const m of config.monitors) {
        const result = await checkEndpoint(m);
        await Monitor.updateOne(
          { monitorId: m.id },
          { $set: result },
          { upsert: true, runValidators: true },
        );
        await syncIncident(result);
      }
      return true;
    } finally {
      running = false;
    }
  }
  function start() {
    if (!config.monitors.length) return;
    const tick = () =>
      run().catch((err) => console.error("Monitor cycle failed:", err.message));
    tick();
    timer = setInterval(tick, config.intervalMs);
  }
  function stop() {
    clearInterval(timer);
  }
  async function list() {
    const saved = await Monitor.find({
      monitorId: { $in: config.monitors.map((m) => m.id) },
    }).lean();
    return config.monitors.map(
      (m) =>
        saved.find((s) => s.monitorId === m.id) || {
          monitorId: m.id,
          name: m.name,
          status: "pending",
          checkedAt: null,
        },
    );
  }
  return { run, start, stop, list };
}
