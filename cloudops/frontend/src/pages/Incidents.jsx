import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, priorities, statuses, categories } from "../lib/api";
import {
  ErrorMessage,
  IncidentTable,
  Loading,
  PageHead,
} from "../components/Ui";
const initial = {
  search: "",
  priority: "",
  status: "",
  category: "",
  sort: "newest",
};
export default function Incidents() {
  const [filters, setFilters] = useState(initial),
    [page, setPage] = useState(1),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [exporting, setExporting] = useState(false);
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v),
  ).toString();
  useEffect(() => {
    const c = new AbortController();
    setBusy(true);
    setError("");
    const timer = setTimeout(
      () =>
        api("/incidents?" + params + "&page=" + page, { signal: c.signal })
          .then(setData)
          .catch((e) => {
            if (e.name !== "AbortError") setError(e.message);
          })
          .finally(() => {
            if (!c.signal.aborted) setBusy(false);
          }),
      200,
    );
    return () => {
      clearTimeout(timer);
      c.abort();
    };
  }, [params, page]);
  function change(e) {
    setPage(1);
    setFilters((old) => ({ ...old, [e.target.name]: e.target.value }));
  }
  async function download() {
    setExporting(true);
    setError("");
    try {
      const blob = await api("/incidents/export?" + params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cloudops-incidents.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e.message);
    } finally {
      setExporting(false);
    }
  }
  return (
    <>
      <PageHead
        title="Incidents"
        description="Track, prioritize and resolve incidents across your workspace."
        action={
          <Link className="btn primary" to="/incidents/new">
            <Plus size={18} />
            New incident
          </Link>
        }
      />
      <section className="panel table-panel">
        <div className="filters">
          <div className="search">
            <Search size={18} />
            <input
              aria-label="Search incidents"
              placeholder="Search incidents…"
              name="search"
              maxLength={100}
              value={filters.search}
              onChange={change}
            />
          </div>
          {[
            ["status", statuses],
            ["priority", priorities],
            ["category", categories],
          ].map(([name, values]) => (
            <select
              aria-label={"Filter by " + name}
              name={name}
              value={filters[name]}
              onChange={change}
              key={name}
            >
              <option value="">
                All{" "}
                {name === "category"
                  ? "categories"
                  : name === "priority"
                    ? "priorities"
                    : "statuses"}
              </option>
              {values.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          ))}
          <select
            aria-label="Sort incidents"
            name="sort"
            value={filters.sort}
            onChange={change}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="updated">Recently updated</option>
          </select>
          <button
            className="btn secondary"
            onClick={download}
            disabled={exporting}
          >
            <Download size={17} />
            {exporting ? "Exporting…" : "CSV"}
          </button>
        </div>
        <ErrorMessage error={error} />
        {busy ? (
          <Loading />
        ) : data ? (
          <>
            <IncidentTable items={data.items} />
            <div className="pagination">
              <span>
                {data.total} incident{data.total !== 1 ? "s" : ""}
              </span>
              <div>
                <button
                  className="icon-btn"
                  aria-label="Previous page"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft />
                </button>
                <span>
                  Page {page} of {data.pages}
                </span>
                <button
                  className="icon-btn"
                  aria-label="Next page"
                  disabled={page >= data.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
          </>
        ) : (
          !error && <Loading />
        )}
      </section>
    </>
  );
}
