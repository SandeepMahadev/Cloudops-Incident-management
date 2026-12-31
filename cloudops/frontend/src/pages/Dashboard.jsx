import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CircleCheck,
  Clock3,
  Layers,
  Plus,
  ArrowUpRight,
  BellRing,
} from "lucide-react";
import { Link } from "react-router-dom";
import { api, categories, priorities, statuses } from "../lib/api";
import {
  ErrorMessage,
  IncidentTable,
  Loading,
  PageHead,
} from "../components/Ui";

function Breakdown({ title, values, labels, colors }) {
  const total = values.reduce((a, b) => a + b.count, 0);
  return (
    <section className="panel">
      <h2>{title}</h2>
      <div className="breakdown">
        {labels.map((label, i) => {
          const count = values.find((x) => x._id === label)?.count || 0;
          return (
            <div className="bar-row" key={label}>
              <div>
                <span>{label}</span>
                <strong>{count}</strong>
              </div>
              <div className="bar-track">
                <div
                  style={{
                    width: (total ? (count / total) * 100 : 0) + "%",
                    background: colors[i],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
export default function Dashboard() {
  const [data, setData] = useState(null),
    [error, setError] = useState("");
  useEffect(() => {
    const ctrl = new AbortController();
    api("/dashboard", { signal: ctrl.signal })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => ctrl.abort();
  }, []);
  return (
    <>
      <PageHead
        title="Overview"
        description="Monitor incidents and service operations at a glance."
        action={
          <Link className="btn primary" to="/incidents/new">
            <Plus size={18} />
            New incident
          </Link>
        }
      />
      <ErrorMessage error={error} />
      {!data && !error && <Loading />}
      {data && (
        <>
          <div className="metric-grid">
            {[
              ["Total incidents", data.total, Layers, "blue"],
              ["Active incidents", data.active, BellRing, "amber"],
              ["Resolved / closed", data.resolved, CircleCheck, "green"],
              ["Critical active", data.critical, AlertTriangle, "red"],
            ].map(([title, value, Icon, color]) => (
              <div className="metric" key={title}>
                <div className={"metric-icon " + color}>
                  <Icon size={21} />
                </div>
                <div className="metric-label">{title}</div>
                <div className="metric-value">{value}</div>
              </div>
            ))}
          </div>
          <div className="resolution panel">
            <div className="metric-icon blue">
              <Clock3 size={22} />
            </div>
            <div>
              <h2>Average resolution time</h2>
              <p>Across incidents with a recorded resolution</p>
            </div>
            <strong>
              {data.averageResolutionMinutes === null
                ? "—"
                : data.averageResolutionMinutes + " min"}
            </strong>
          </div>
          <div className="chart-grid">
            <Breakdown
              title="Incidents by status"
              values={data.status}
              labels={statuses}
              colors={["#e8a23a", "#4978d7", "#2fa77c", "#8190a0"]}
            />
            <Breakdown
              title="Incidents by priority"
              values={data.priority}
              labels={priorities}
              colors={["#8190a0", "#e8a23a", "#ee8446", "#e05d60"]}
            />
          </div>
          <section className="category-panel">
            <Breakdown
              title="Incidents by category"
              values={data.category}
              labels={categories}
              colors={[
                "#4978d7",
                "#7589ce",
                "#2fa77c",
                "#ee8446",
                "#7e69c5",
                "#8190a0",
              ]}
            />
          </section>
          <section className="panel table-panel">
            <div className="panel-head">
              <h2>Recent incidents</h2>
              <Link to="/incidents" className="text-link">
                View all <ArrowUpRight size={15} />
              </Link>
            </div>
            <IncidentTable items={data.recent} />
          </section>
        </>
      )}
    </>
  );
}
