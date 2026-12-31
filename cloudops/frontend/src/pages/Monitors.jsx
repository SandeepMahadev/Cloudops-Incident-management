import { useEffect, useState } from "react";
import {
  Activity,
  RefreshCw,
  CircleCheck,
  AlertTriangle,
  Clock3,
} from "lucide-react";
import { api, dateLabel } from "../lib/api";
import { useAuth } from "../lib/Auth";
import {
  Badge,
  Empty,
  ErrorMessage,
  Loading,
  PageHead,
} from "../components/Ui";

export default function Monitors() {
  const { user } = useAuth();
  const [items, setItems] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    const load = () =>
      api("/monitors", { signal: c.signal })
        .then(setItems)
        .catch((e) => {
          if (e.name !== "AbortError") setError(e.message);
        });
    load();
    const timer = setInterval(load, 15000);
    return () => {
      c.abort();
      clearInterval(timer);
    };
  }, []);
  async function check() {
    setBusy(true);
    setError("");
    try {
      setItems(await api("/monitors/check", { method: "POST" }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const up = items?.filter((i) => i.status === "up").length || 0,
    down = items?.filter((i) => i.status === "down").length || 0;
  return (
    <>
      <PageHead
        title="API health"
        description="Availability and response times for configured service endpoints."
        action={
          user.role === "admin" && (
            <button className="btn primary" onClick={check} disabled={busy}>
              <RefreshCw size={17} className={busy ? "spin" : ""} />
              {busy ? "Checking…" : "Run health check"}
            </button>
          )
        }
      />
      <ErrorMessage error={error} />
      {items === null ? (
        !error && <Loading />
      ) : (
        <>
          <div className="metric-grid monitor-metrics">
            {[
              ["Configured endpoints", items.length, Activity, "blue"],
              ["Operational", up, CircleCheck, "green"],
              ["Unavailable", down, AlertTriangle, "red"],
            ].map(([t, v, Icon, c]) => (
              <div className="metric" key={t}>
                <div className={"metric-icon " + c}>
                  <Icon size={22} />
                </div>
                <div className="metric-label">{t}</div>
                <div className="metric-value">{v}</div>
              </div>
            ))}
          </div>
          <section className="panel table-panel">
            <div className="panel-head">
              <h2>Service checks</h2>
              <span className="muted">Refreshes every 15 seconds</span>
            </div>
            {!items.length ? (
              <Empty>
                No endpoints configured. Set MONITORS_JSON in backend/.env and
                restart.
              </Empty>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Response time</th>
                      <th>HTTP status</th>
                      <th>Last checked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((i) => (
                      <tr key={i.monitorId}>
                        <td>
                          <strong>{i.name}</strong>
                          <small>{i.message || "Awaiting first check"}</small>
                        </td>
                        <td>
                          <Badge
                            value={
                              i.status === "up"
                                ? "Operational"
                                : i.status === "down"
                                  ? "Down"
                                  : "Pending"
                            }
                          />
                        </td>
                        <td>
                          {i.latencyMs == null ? "—" : i.latencyMs + " ms"}
                        </td>
                        <td>{i.statusCode || "—"}</td>
                        <td>{dateLabel(i.checkedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <div className="notice info">
            <Clock3 size={18} />A failing endpoint creates one active incident.
            A successful subsequent check resolves that incident automatically.
          </div>
        </>
      )}
    </>
  );
}
