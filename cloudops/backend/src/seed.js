import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Incident from "./models/Incident.js";
import { getConfig } from "./config/env.js";

try {
  const config = getConfig();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password ||
    password === "change-this-admin-password" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  )
    throw new Error(
      "Set ADMIN_EMAIL and a unique ADMIN_PASSWORD in backend/.env",
    );
  await mongoose.connect(config.mongoUri);
  await User.init();
  const existing = await User.findOne({ email });
  if (existing && existing.role !== "admin")
    throw new Error(
      "Email belongs to a developer; choose a separate administrator email",
    );
  if (!existing)
    await User.create({
      name: "CloudOps Admin",
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: "admin",
    });
  // Seed only on explicit invocation, never overwrite existing accounts or incidents.
  if (
    process.argv.includes("--demo") &&
    (await Incident.countDocuments()) === 0
  ) {
    const admin = await User.findOne({ email });
    const samples = [
      [
        "Database connection errors",
        "Connection pool exhausted during a test import",
        "Critical",
        "Database",
        "Open",
      ],
      [
        "Slow authentication endpoint",
        "Investigate latency in the login workflow",
        "High",
        "API",
        "In Progress",
      ],
      [
        "Deployment verification failed",
        "The staging smoke test returned an error",
        "Medium",
        "Infrastructure",
        "Open",
      ],
      [
        "Incorrect dashboard label",
        "Corrected a misleading label in the overview",
        "Low",
        "Application",
        "Resolved",
      ],
    ];
    await Incident.insertMany(
      samples.map(([title, description, priority, category, status]) => ({
        title,
        description,
        priority,
        category,
        status,
        active: status !== "Resolved",
        createdBy: admin.id,
        resolvedAt: status === "Resolved" ? new Date() : null,
        activity: [{ actor: "Demo seed", action: "Created sample record" }],
      })),
    );
  }
  console.log(
    existing
      ? "Admin already exists; password unchanged."
      : "Admin account created.",
  );
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
