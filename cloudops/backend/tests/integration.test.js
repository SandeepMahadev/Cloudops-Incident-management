import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import http from "node:http";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import request from "supertest";
import User from "../src/models/User.js";
import Incident from "../src/models/Incident.js";
import Monitor from "../src/models/Monitor.js";
import { createMonitorService } from "../src/services/monitor.js";
import { createApp } from "../src/app.js";

const uri = process.env.MONGODB_TEST_URI;
test(
  "MongoDB integration: auth, CRUD, permissions, analytics, CSV, and outage recovery",
  { skip: !uri },
  async () => {
    const dbName = "cloudops_test_" + randomUUID().replaceAll("-", "");
    const config = {
      jwtSecret: "integration-secret-at-least-32-characters",
      clientOrigin: "http://localhost:5173",
      monitors: [],
      intervalMs: 60000,
    };
    let healthy = false;
    const service = http.createServer((_req, res) => {
      res.statusCode = healthy ? 200 : 503;
      res.end("test");
    });
    try {
      await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
      await Promise.all([User.init(), Incident.init(), Monitor.init()]);
      await new Promise((resolve) => service.listen(0, "127.0.0.1", resolve));
      config.monitors = [
        {
          id: "test-api",
          name: "Test API",
          url: "http://127.0.0.1:" + service.address().port,
        },
      ];
      const monitor = createMonitorService(config);
      const app = createApp(config, monitor),
        client = request(app);
      const pass = "testPassword123!";
      await User.create({
        name: "Admin",
        email: "admin@test.example",
        passwordHash: await bcrypt.hash(pass, 4),
        role: "admin",
      });
      const admin = (
        await client
          .post("/api/auth/login")
          .send({ email: "admin@test.example", password: pass })
          .expect(200)
      ).body;
      const dev = (
        await client
          .post("/api/auth/register")
          .send({
            name: "Developer",
            email: "dev@test.example",
            password: pass,
            role: "admin",
          })
          .expect(201)
      ).body;
      const other = (
        await client
          .post("/api/auth/register")
          .send({ name: "Other", email: "other@test.example", password: pass })
          .expect(201)
      ).body;
      assert.equal(dev.user.role, "developer");
      await client
        .post("/api/auth/register")
        .send({ name: "Duplicate", email: "dev@test.example", password: pass })
        .expect(409);
      await client
        .post("/api/auth/login")
        .send({ email: "dev@test.example", password: "wrongpass" })
        .expect(401);
      const h = (user) => ({ Authorization: "Bearer " + user.token });
      await client.get("/api/auth/me").set(h(dev)).expect(200);
      await client.get("/api/users").set(h(dev)).expect(403);
      await client
        .post("/api/incidents")
        .set(h(dev))
        .send({ title: "x" })
        .expect(400);
      const fields = {
        title: "Database timeout",
        description: "Connection was interrupted",
        priority: "High",
        category: "Database",
      };
      const created = (
        await client.post("/api/incidents").set(h(dev)).send(fields).expect(201)
      ).body;
      const path = "/api/incidents/" + created._id;
      await client.get("/api/incidents/bad-id").set(h(dev)).expect(400);
      await client
        .patch(path)
        .set(h(other))
        .send({ status: "Resolved" })
        .expect(403);
      await client
        .patch(path)
        .set(h(dev))
        .send({ assignee: other.user.id })
        .expect(403);
      await client
        .patch(path)
        .set(h(dev))
        .send({ status: "Closed" })
        .expect(400);
      await client
        .patch(path)
        .set(h(admin))
        .send({ assignee: other.user.id })
        .expect(200);
      await client
        .patch(path)
        .set(h(other))
        .send({ status: "In Progress" })
        .expect(200);
      const resolved = (
        await client
          .patch(path)
          .set(h(other))
          .send({ status: "Resolved" })
          .expect(200)
      ).body;
      assert.ok(resolved.resolvedAt);
      assert.equal(resolved.active, false);
      assert.equal(resolved.activity.length, 4);
      const list = (
        await client
          .get("/api/incidents?search=database&priority=High&limit=1")
          .set(h(dev))
          .expect(200)
      ).body;
      assert.equal(list.total, 1);
      await client
        .get("/api/incidents?search=%20%20")
        .set(h(dev))
        .expect(400);
      await client
        .get("/api/incidents?page=1&page=2")
        .set(h(dev))
        .expect(400);
      await client
        .get("/api/incidents?sort=constructor")
        .set(h(dev))
        .expect(400);
      const detail = await client.get(path).set(h(dev)).expect(200);
      assert.equal(detail.body.createdBy.name, "Developer");
      const stats = (await client.get("/api/dashboard").set(h(dev)).expect(200))
        .body;
      assert.equal(stats.total, 1);
      assert.equal(stats.resolved, 1);
      const csv = await client
        .get("/api/incidents/export")
        .set(h(dev))
        .expect(200)
        .expect("Content-Type", /csv/);
      assert.match(csv.text, /Database timeout/);
      await client.delete(path).set(h(dev)).expect(403);
      await client.delete(path).set(h(admin)).expect(204);
      await client.get(path).set(h(dev)).expect(404);
      await client.post("/api/monitors/check").set(h(dev)).expect(403);
      await client.post("/api/monitors/check").set(h(admin)).expect(200);
      await client.post("/api/monitors/check").set(h(admin)).expect(200);
      assert.equal(
        await Incident.countDocuments({ monitorId: "test-api", active: true }),
        1,
      );
      const auto = await Incident.findOne({ monitorId: "test-api" });
      assert.ok(auto.createdAt);
      assert.ok(auto.updatedAt);
      healthy = true;
      await client.post("/api/monitors/check").set(h(admin)).expect(200);
      const recovered = await Incident.findById(auto.id);
      assert.equal(recovered.status, "Resolved");
      assert.equal(recovered.active, false);
      assert.equal(recovered.activity.length, 2);
      healthy = false;
      await monitor.run();
      assert.equal(await Incident.countDocuments({ monitorId: "test-api" }), 2);
    } finally {
      if (service.listening)
        await new Promise((resolve) => service.close(resolve));
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
      }
    }
  },
);
