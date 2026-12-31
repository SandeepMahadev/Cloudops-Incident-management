import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2, Clock3 } from "lucide-react";
import {
  api,
  categories,
  priorities,
  nextStatuses,
  dateLabel,
} from "../lib/api";
import { useAuth } from "../lib/Auth";
import { Badge, ErrorMessage, Loading, PageHead } from "../components/Ui";

const blank = {
  title: "",
  description: "",
  priority: "Medium",
  category: "Application",
  status: "Open",
  assignee: null,
};
export default function IncidentDetail({ create = false }) {
  const { id } = useParams(),
    navigate = useNavigate(),
    { user } = useAuth();
  const [record, setRecord] = useState(null),
    [form, setForm] = useState(blank),
    [users, setUsers] = useState([]),
    [error, setError] = useState(""),
    [success, setSuccess] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!create),
    [deleteConfirm, setDeleteConfirm] = useState(false);
  const admin = user.role === "admin";
  const editable =
    create ||
    admin ||
    record?.createdBy?._id === user.id ||
    record?.assignee?._id === user.id;
  function hydrate(i) {
    setRecord(i);
    setForm({
      title: i.title,
      description: i.description,
      priority: i.priority,
      category: i.category,
      status: i.status,
      assignee: i.assignee?._id || null,
    });
  }
  useEffect(() => {
    const c = new AbortController();
    setError("");
    setSuccess("");
    setDeleteConfirm(false);
    if (create) {
      setRecord(null);
      setForm(blank);
      setLoading(false);
    } else {
      setLoading(true);
      api("/incidents/" + id, { signal: c.signal })
        .then(hydrate)
        .catch((e) => {
          if (e.name !== "AbortError") setError(e.message);
        })
        .finally(() => {
          if (!c.signal.aborted) setLoading(false);
        });
    }
    if (admin && !create)
      api("/users", { signal: c.signal })
        .then(setUsers)
        .catch((e) => {
          if (e.name !== "AbortError") setError(e.message);
        });
    return () => c.abort();
  }, [id, create, admin]);
  function change(e) {
    setForm((old) => ({
      ...old,
      [e.target.name]:
        e.target.value || (e.target.name === "assignee" ? null : ""),
    }));
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const { assignee, ...fields } = form;
      const body = admin && !create ? { ...fields, assignee } : fields;
      const saved = await api(create ? "/incidents" : "/incidents/" + id, {
        method: create ? "POST" : "PATCH",
        body,
      });
      if (create) navigate("/incidents/" + saved._id);
      else {
        hydrate(saved);
        setSuccess("Incident updated successfully.");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api("/incidents/" + id, { method: "DELETE" });
      navigate("/incidents");
    } catch (e) {
      setError(e.message);
      setBusy(false);
      setDeleteConfirm(false);
    }
  }
  return (
    <>
      <Link to="/incidents" className="back-link">
        <ArrowLeft size={16} />
        All incidents
      </Link>
      <PageHead
        title={
          create ? "Report an incident" : record?.title || "Incident details"
        }
        description={
          create
            ? "Describe the issue and select its priority."
            : record
              ? "#" +
                record._id.slice(-6).toUpperCase() +
                " · " +
                record.category
              : ""
        }
        action={record && <Badge value={record.status} />}
      />
      <ErrorMessage error={error} />
      {success && (
        <div className="notice info" role="status">
          {success}
        </div>
      )}
      {loading ? (
        <Loading />
      ) : (
        (create || record) && (
          <div className="detail-grid">
            <form className="panel detail-form" onSubmit={save}>
              <h2>{create ? "Incident information" : "Incident details"}</h2>
              {!editable && (
                <p className="muted">
                  Read-only: only the reporter, assignee or administrator can
                  edit.
                </p>
              )}
              <label>
                Title
                <input
                  name="title"
                  value={form.title}
                  onChange={change}
                  required
                  minLength={3}
                  maxLength={120}
                  disabled={!editable}
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  rows={6}
                  value={form.description}
                  onChange={change}
                  required
                  minLength={5}
                  maxLength={2000}
                  disabled={!editable}
                />
              </label>
              <div className="form-grid">
                <label>
                  Priority
                  <select
                    name="priority"
                    value={form.priority}
                    onChange={change}
                    disabled={!editable}
                  >
                    {priorities.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Category
                  <select
                    name="category"
                    value={form.category}
                    onChange={change}
                    disabled={!editable}
                  >
                    {categories.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              </div>
              {!create && (
                <div className="form-grid">
                  <label>
                    Status
                    <select
                      name="status"
                      value={form.status}
                      onChange={change}
                      disabled={!editable}
                    >
                      {(nextStatuses[record.status] || []).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  {admin && (
                    <label>
                      Assignee
                      <select
                        name="assignee"
                        value={form.assignee || ""}
                        onChange={change}
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => (
                          <option key={u._id} value={u._id}>
                            {u.name} ({u.role})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}
              <div className="form-actions">
                {editable && (
                  <button className="btn primary" disabled={busy}>
                    <Save size={17} />
                    {busy
                      ? "Saving…"
                      : create
                        ? "Create incident"
                        : "Save changes"}
                  </button>
                )}
                {!create && admin && !deleteConfirm && (
                  <button
                    className="btn danger-btn"
                    type="button"
                    disabled={busy}
                    onClick={() => setDeleteConfirm(true)}
                  >
                    <Trash2 size={17} />
                    Delete
                  </button>
                )}
              </div>
              {deleteConfirm && (
                <div className="notice error">
                  <div>
                    <strong>Delete this incident permanently?</strong>
                    <p>This also removes its activity history.</p>
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn danger-btn"
                        disabled={busy}
                        onClick={remove}
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={() => setDeleteConfirm(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </form>
            {record && (
              <div className="detail-aside">
                <section className="panel">
                  <h2>Record information</h2>
                  <dl>
                    <dt>Reporter</dt>
                    <dd>{record.createdBy?.name || "Monitoring service"}</dd>
                    <dt>Assignee</dt>
                    <dd>{record.assignee?.name || "Unassigned"}</dd>
                    <dt>Created</dt>
                    <dd>{dateLabel(record.createdAt)}</dd>
                    <dt>Resolved</dt>
                    <dd>{dateLabel(record.resolvedAt)}</dd>
                  </dl>
                </section>
                <section className="panel">
                  <h2>Activity history</h2>
                  <div className="timeline">
                    {[...record.activity].reverse().map((a, i) => (
                      <div className="timeline-item" key={i}>
                        <div className="timeline-dot">
                          <Clock3 size={14} />
                        </div>
                        <div>
                          <strong>{a.action}</strong>
                          <p>{a.actor}</p>
                          <small>{dateLabel(a.at)}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        )
      )}
    </>
  );
}
