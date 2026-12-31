import mongoose from "mongoose";
import Incident from "../models/Incident.js";
import User from "../models/User.js";
import { HttpError } from "../utils/errors.js";
import {
  assertTransition,
  categories,
  csvCell,
  isActive,
  literalRegex,
  priorities,
  statuses,
  validateIncident,
} from "../utils/incident.js";

const populate = (q) =>
  q.populate("createdBy", "name email").populate("assignee", "name email");
const validId = (id) =>
  typeof id === "string" &&
  /^[a-f\d]{24}$/i.test(id) &&
  mongoose.isValidObjectId(id);
async function findIncident(id) {
  if (!validId(id)) throw new HttpError(400, "Invalid incident ID");
  const doc = await Incident.findById(id);
  if (!doc) throw new HttpError(404, "Incident not found");
  return doc;
}
function filters(query) {
  const filter = {};
  for (const [key, allowed] of Object.entries({
    priority: priorities,
    status: statuses,
    category: categories,
  })) {
    if (key in query) {
      if (typeof query[key] !== "string")
        throw new HttpError(400, `Invalid ${key} filter`);
      if (query[key] && !allowed.includes(query[key]))
        throw new HttpError(400, `Invalid ${key} filter`);
      if (query[key]) filter[key] = query[key];
    }
  }
  if ("search" in query) {
    if (
      typeof query.search !== "string" ||
      !query.search.trim() ||
      query.search.length > 100
    )
      throw new HttpError(400, "Invalid search");
    const re = new RegExp(literalRegex(query.search.trim()), "i");
    filter.$or = [{ title: re }, { description: re }];
  }
  return filter;
}
function pagination(query) {
  const numericQuery = (key, fallback) => {
    if (!(key in query)) return fallback;
    if (typeof query[key] !== "string" || !/^\d+$/.test(query[key]))
      throw new HttpError(400, "Invalid pagination");
    return Number(query[key]);
  };
  const page = numericQuery("page", 1),
    limit = numericQuery("limit", 10);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 10000 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 50
  )
    throw new HttpError(400, "Invalid pagination");
  const sorts = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    updated: { updatedAt: -1, _id: -1 },
  };
  const key = query.sort === undefined ? "newest" : query.sort;
  if (typeof key !== "string" || !Object.hasOwn(sorts, key))
    throw new HttpError(400, "Invalid sort");
  return { page, limit, sort: sorts[key] };
}
export function canEdit(user, incident) {
  return (
    user.role === "admin" ||
    [incident.createdBy, incident.assignee].some(
      (id) => id && String(id) === String(user._id),
    )
  );
}
export async function list(req, res) {
  const filter = filters(req.query),
    { page, limit, sort } = pagination(req.query);
  const [items, total] = await Promise.all([
    populate(
      Incident.find(filter)
        .select("-activity")
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
    Incident.countDocuments(filter),
  ]);
  res.json({
    items,
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
}
export async function detail(req, res) {
  const doc = await findIncident(req.params.id);
  res.json(
    await doc.populate([
      { path: "createdBy", select: "name email" },
      { path: "assignee", select: "name email" },
    ]),
  );
}
export async function create(req, res) {
  const fields = validateIncident(req.body, true);
  const doc = await Incident.create({
    ...fields,
    status: "Open",
    createdBy: req.user.id,
    activity: [{ actor: req.user.name, action: "Created incident" }],
  });
  res.status(201).json(await populate(Incident.findById(doc.id)));
}
export async function update(req, res) {
  const doc = await findIncident(req.params.id);
  if (!canEdit(req.user, doc))
    throw new HttpError(
      403,
      "Only the reporter, assignee or administrator can edit this incident",
    );
  const fields = validateIncident(req.body);
  if ("assignee" in req.body) {
    if (req.user.role !== "admin")
      throw new HttpError(403, "Only administrators can assign incidents");
    const id = req.body.assignee;
    if (id !== null && (!validId(id) || !(await User.exists({ _id: id }))))
      throw new HttpError(400, "Assignee not found");
    fields.assignee = id;
  }
  const changes = [];
  for (const [key, value] of Object.entries(fields)) {
    if (String(doc[key]) === String(value)) continue;
    if (key === "status") {
      assertTransition(doc.status, value);
      doc.active = isActive(value);
      if (value === "Resolved") doc.resolvedAt = new Date();
      else if (doc.active) doc.resolvedAt = null;
      changes.push(`Status: ${doc.status} → ${value}`);
    } else if (key === "assignee") {
      changes.push(value ? "Changed assignee" : "Removed assignee");
    } else changes.push(`Updated ${key}`);
    doc[key] = value;
  }
  if (changes.length) {
    doc.activity.push({ actor: req.user.name, action: changes.join("; ") });
    await doc.save();
  }
  res.json(await populate(Incident.findById(doc.id)));
}
export async function remove(req, res) {
  const doc = await findIncident(req.params.id);
  await doc.deleteOne();
  res.status(204).end();
}
export async function exportCsv(req, res) {
  const filter = filters(req.query);
  const items = await populate(
    Incident.find(filter).sort({ createdAt: -1 }).limit(1000),
  ).lean();
  const rows = [
    [
      "ID",
      "Title",
      "Description",
      "Priority",
      "Category",
      "Status",
      "Reporter",
      "Assignee",
      "Created",
      "Resolved",
    ],
    ...items.map((i) => [
      i._id,
      i.title,
      i.description,
      i.priority,
      i.category,
      i.status,
      i.createdBy?.name || "System",
      i.assignee?.name || "",
      i.createdAt.toISOString(),
      i.resolvedAt?.toISOString() || "",
    ]),
  ];
  res
    .set("Content-Type", "text/csv; charset=utf-8")
    .attachment("cloudops-incidents.csv")
    .send(rows.map((row) => row.map(csvCell).join(",")).join("\r\n"));
}
export async function stats(_req, res) {
  const [status, priority, category, resolution, recent] = await Promise.all([
    Incident.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),
    Incident.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { resolvedAt: { $type: "date" } } },
      {
        $group: {
          _id: null,
          avg: { $avg: { $subtract: ["$resolvedAt", "$createdAt"] } },
        },
      },
    ]),
    populate(
      Incident.find().select("-activity").sort({ createdAt: -1 }).limit(5),
    ).lean(),
  ]);
  const byStatus = Object.fromEntries(status.map((x) => [x._id, x.count]));
  res.json({
    total: status.reduce((n, x) => n + x.count, 0),
    active: (byStatus.Open || 0) + (byStatus["In Progress"] || 0),
    resolved: (byStatus.Resolved || 0) + (byStatus.Closed || 0),
    critical: await Incident.countDocuments({
      priority: "Critical",
      active: true,
    }),
    averageResolutionMinutes: resolution.length
      ? Math.round(resolution[0].avg / 60000)
      : null,
    status,
    priority,
    category,
    recent,
  });
}
