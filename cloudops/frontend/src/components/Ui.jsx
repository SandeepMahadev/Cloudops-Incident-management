import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { dateLabel } from "../lib/api";

export function ErrorMessage({ error }) {
  return error ? (
    <div className="notice error" role="alert">
      <AlertCircle size={18} />
      {error}
    </div>
  ) : null;
}
export function Loading() {
  return (
    <div className="empty" role="status">
      <LoaderCircle className="spin" size={28} /> Loading…
    </div>
  );
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox size={32} />
      <p>{children}</p>
    </div>
  );
}
export function Badge({ value }) {
  return (
    <span
      className={"badge " + String(value).toLowerCase().replaceAll(" ", "-")}
    >
      <i />
      {value}
    </span>
  );
}
export function PageHead({ title, description, action }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function IncidentTable({ items = [] }) {
  if (!items.length) return <Empty>No incidents match this view.</Empty>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Incident</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i._id}>
              <td>
                <Link className="incident-link" to={"/incidents/" + i._id}>
                  {i.title}
                </Link>
                <small>
                  {i.category} · #{i._id.slice(-6).toUpperCase()}
                </small>
              </td>
              <td>
                <Badge value={i.priority} />
              </td>
              <td>
                <Badge value={i.status} />
              </td>
              <td>{i.assignee?.name || "Unassigned"}</td>
              <td className="muted">{dateLabel(i.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
