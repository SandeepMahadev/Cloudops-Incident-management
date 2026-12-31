import "dotenv/config";

export function getConfig() {
  const {
    MONGODB_URI,
    JWT_SECRET,
    CLIENT_ORIGIN = "http://localhost:5173",
  } = process.env;
  if (!MONGODB_URI) throw new Error("Set MONGODB_URI in backend/.env");
  if (
    !JWT_SECRET ||
    JWT_SECRET.length < 32 ||
    JWT_SECRET.startsWith("replace_with")
  ) {
    throw new Error("Set a random JWT_SECRET of at least 32 characters");
  }
  const port = Number(process.env.PORT || 5000);
  const interval = Number(process.env.MONITOR_INTERVAL_SECONDS || 60);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid PORT");
  if (!Number.isFinite(interval) || interval < 15 || interval > 3600)
    throw new Error("MONITOR_INTERVAL_SECONDS must be 15–3600");
  let monitors;
  try {
    monitors = JSON.parse(process.env.MONITORS_JSON || "[]");
  } catch {
    throw new Error("MONITORS_JSON must be valid JSON");
  }
  if (!Array.isArray(monitors) || monitors.length > 10)
    throw new Error("MONITORS_JSON must contain at most 10 endpoints");
  const seen = new Set();
  for (const m of monitors) {
    if (
      !m ||
      !/^[a-z0-9-]{1,40}$/.test(m.id) ||
      typeof m.name !== "string" ||
      !m.name.trim() ||
      m.name.length > 100 ||
      typeof m.url !== "string" ||
      seen.has(m.id)
    )
      throw new Error("Invalid or duplicate monitor id/name");
    let url;
    try {
      url = new URL(m.url);
    } catch {
      throw new Error(`Monitor ${m.id} requires a valid URL`);
    }
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw new Error(
        "Monitor requires a trusted HTTP(S) URL without credentials",
      );
    seen.add(m.id);
  }
  return {
    mongoUri: MONGODB_URI,
    jwtSecret: JWT_SECRET,
    clientOrigin: CLIENT_ORIGIN,
    port,
    intervalMs: interval * 1000,
    monitors,
  };
}
