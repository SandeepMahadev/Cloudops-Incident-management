import test from "node:test";
import assert from "node:assert/strict";
import {
  assertTransition,
  csvCell,
  isActive,
  literalRegex,
  validateIncident,
} from "../src/utils/incident.js";
import { canEdit } from "../src/controllers/incidents.js";
import { checkEndpoint } from "../src/services/monitor.js";
import { createApp } from "../src/app.js";
import request from "supertest";

const fields = {
  title: " API unavailable ",
  description: "Endpoint returns errors",
  priority: "High",
  category: "API",
};
test("valid incident is trimmed and unrecognized fields are ignored", () => {
  assert.deepEqual(
    validateIncident({ ...fields, createdBy: "spoof", active: false }, true),
    { ...fields, title: "API unavailable" },
  );
});
test("incident validation rejects missing title, invalid priority and non-open creation", () => {
  assert.throws(
    () => validateIncident({ ...fields, title: " " }, true),
    /Title/,
  );
  assert.throws(
    () => validateIncident({ ...fields, priority: "urgent" }, true),
    /priority/,
  );
  assert.throws(
    () => validateIncident({ ...fields, status: "Closed" }, true),
    /Open/,
  );
});
test("status transition rules reject skipping resolution", () => {
  assert.doesNotThrow(() => assertTransition("Open", "Resolved"));
  assert.doesNotThrow(() => assertTransition("Resolved", "Closed"));
  assert.throws(() => assertTransition("Open", "Closed"), /Cannot change/);
  assert.equal(isActive("In Progress"), true);
  assert.equal(isActive("Resolved"), false);
});
test("CSV escaping protects formulas and quotes", () => {
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.equal(csvCell("  @SUM(A1)"), '"\'  @SUM(A1)"');
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
});
test("search treats regex punctuation literally", () => {
  assert.equal(new RegExp(literalRegex("a.*[b]")).test("a.*[b]"), true);
  assert.equal(new RegExp(literalRegex("a.*[b]")).test("axxxb"), false);
});
test("edit permissions allow admin, reporter and assigned developer only", () => {
  const doc = { createdBy: "a", assignee: "b" };
  assert.equal(canEdit({ role: "admin", _id: "z" }, doc), true);
  assert.equal(canEdit({ role: "developer", _id: "a" }, doc), true);
  assert.equal(canEdit({ role: "developer", _id: "b" }, doc), true);
  assert.equal(canEdit({ role: "developer", _id: "z" }, doc), false);
});
test("monitor recognizes successful, failed and rejected requests", async () => {
  const m = { id: "test", name: "API", url: "http://example.test" };
  const up = await checkEndpoint(m, async (_url, opts) => {
    assert.equal(opts.redirect, "manual");
    return new Response("ok", { status: 200 });
  });
  assert.equal(up.status, "up");
  assert.equal(up.statusCode, 200);
  const down = await checkEndpoint(
    m,
    async () => new Response("error", { status: 503 }),
  );
  assert.equal(down.status, "down");
  assert.equal(down.statusCode, 503);
  const rejected = await checkEndpoint(m, async () => {
    throw new Error("network");
  });
  assert.equal(rejected.status, "down");
  assert.equal(rejected.statusCode, null);
});
test("monitor treats redirects as unavailable without following them", async () => {
  const result = await checkEndpoint(
    { id: "redirect", name: "Redirecting API", url: "http://example.test" },
    async (_url, options) => {
      assert.equal(options.redirect, "manual");
      return new Response(null, {
        status: 302,
        headers: { location: "https://other.example" },
      });
    },
  );
  assert.equal(result.status, "down");
  assert.equal(result.statusCode, 302);
  assert.equal(result.message, "HTTP 302");
});
const app = createApp(
  {
    jwtSecret: "test-secret-that-is-over-32-characters",
    clientOrigin: "http://localhost:5173",
  },
  { list: async () => [], run: async () => true },
);
test("protected API rejects unauthenticated and malformed tokens", async () => {
  await request(app).get("/api/incidents").expect(401);
  await request(app)
    .get("/api/incidents")
    .set("Authorization", "Bearer invalid")
    .expect(401);
});
test("unrecognized route and malformed JSON return JSON errors", async () => {
  await request(app)
    .get("/api/missing")
    .expect(404)
    .expect("Content-Type", /json/);
  const malformed = await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400)
    .expect("Content-Type", /json/);
  assert.equal(malformed.body.message, "Invalid JSON body");
});
test("JSON parser and auth reject non-object bodies; oversized JSON returns 413", async () => {
  await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send([])
    .expect(400)
    .expect({ message: "Expected an object" });
  for (const body of ['"scalar"', "null"]) {
    await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send(body)
      .expect(400)
      .expect({ message: "Invalid JSON body" });
  }
  await request(app)
    .post("/api/auth/login")
    .set("Content-Type", "application/json")
    .send(JSON.stringify("x".repeat(110_000)))
    .expect(413)
    .expect({ message: "Request body too large" });
});
