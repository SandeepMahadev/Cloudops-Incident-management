import { HttpError } from "./errors.js";

export const priorities = ["Low", "Medium", "High", "Critical"];
export const statuses = ["Open", "In Progress", "Resolved", "Closed"];
export const categories = [
  "API",
  "Database",
  "Infrastructure",
  "Security",
  "Application",
  "Other",
];
export const isActive = (status) =>
  status === "Open" || status === "In Progress";
const transitions = {
  Open: ["In Progress", "Resolved"],
  "In Progress": ["Open", "Resolved"],
  Resolved: ["Open", "Closed"],
  Closed: ["Open"],
};
export function assertTransition(from, to) {
  if (from !== to && !transitions[from]?.includes(to))
    throw new HttpError(400, `Cannot change status from ${from} to ${to}`);
}
export function textField(value, label, min, max) {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  ) {
    throw new HttpError(400, `${label} must contain ${min}–${max} characters`);
  }
  return value.trim();
}
function choice(value, label, choices) {
  if (!choices.includes(value)) throw new HttpError(400, `Invalid ${label}`);
  return value;
}
export function validateIncident(body, create = false) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new HttpError(400, "Expected an object");
  const out = {};
  if (create || "title" in body)
    out.title = textField(body.title, "Title", 3, 120);
  if (create || "description" in body)
    out.description = textField(body.description, "Description", 5, 2000);
  if (create || "priority" in body)
    out.priority = choice(body.priority, "priority", priorities);
  if (create || "category" in body)
    out.category = choice(body.category, "category", categories);
  if ("status" in body) out.status = choice(body.status, "status", statuses);
  if (create && out.status && out.status !== "Open")
    throw new HttpError(400, "New incidents must be Open");
  return out;
}
export function csvCell(value) {
  let s = String(value ?? "");
  // Prevent spreadsheet formula execution, including leading whitespace.
  if (/^[\s]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function literalRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
