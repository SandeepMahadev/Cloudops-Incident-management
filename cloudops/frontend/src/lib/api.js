const BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export async function api(path, options = {}) {
  const token = sessionStorage.getItem("cloudops-token");
  const { body, ...rest } = options;
  const headers = {
    ...(token ? { Authorization: "Bearer " + token } : {}),
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
  };
  let response;
  try {
    response = await fetch(BASE + path, {
      ...rest,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new Error(
      "Unable to reach the API. Check that the server is running.",
    );
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401 && token)
      window.dispatchEvent(new Event("cloudops-session-expired"));
    throw new Error(error.message || `Request failed (${response.status})`);
  }
  if (response.status === 204) return null;
  if (response.headers.get("content-type")?.includes("text/csv"))
    return response.blob();
  return response.json();
}
export const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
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
export const nextStatuses = {
  Open: ["Open", "In Progress", "Resolved"],
  "In Progress": ["In Progress", "Open", "Resolved"],
  Resolved: ["Resolved", "Open", "Closed"],
  Closed: ["Closed", "Open"],
};
