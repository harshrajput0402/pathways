"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { REQUEST_TYPES } from "@/lib/validation";
import { LoadingState } from "@/components/LoadingState";

type RequestRow = {
  id: string;
  name: string;
  request_type: string;
  city_area: string;
  language: string;
  status: string;
  created_at: string;
  provider_name: string | null;
};

type ListResult = {
  rows: RequestRow[];
  total: number;
  page: number;
  pageSize: number;
  statusCounts: Record<string, number>;
};

const STATUSES = ["new", "contacted", "matched", "closed"];

export function RequestDashboard() {
  const [data, setData] = useState<ListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [retryPage, setRetryPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [requestType, setRequestType] = useState("");
  const [city, setCity] = useState("");
  const [appliedParams, setAppliedParams] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const load = useCallback(async (nextPage = page) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(nextPage) });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (requestType) params.set("requestType", requestType);
    if (city.trim()) params.set("city", city.trim());
    try {
      const response = await fetch(`/api/requests?${params.toString()}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load requests.");
      setData(result);
      setPage(nextPage);
      setAppliedParams(params.toString());
    } catch (issue) {
      setRetryPage(nextPage);
      setError(issue instanceof Error ? issue.message : "Unable to load requests.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, requestType, city]);

  useEffect(() => {
    void load(1);
    // Load once on entry; subsequent loads are driven by form and pagination.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    void load(1);
  }

  async function downloadCsv() {
    setExporting(true);
    setExportError("");
    try {
      const params = new URLSearchParams(appliedParams);
      params.set("format", "csv");
      const response = await fetch(`/api/requests?${params.toString()}`);
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Unable to export requests.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "student-requests.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (issue) {
      setExportError(issue instanceof Error ? issue.message : "Unable to export requests.");
    } finally {
      setExporting(false);
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="console-topline">
        <div><span className="eyebrow">Operations</span><h1>Student requests</h1><p>Review incoming requests and coordinate the next step.</p></div>
      </div>
      <section className="stats-grid" aria-label="Request status overview">
        {STATUSES.map((item) => (
          <article className="stat-card" key={item}>
            <span>{item.charAt(0).toUpperCase() + item.slice(1)}</span>
            <strong>{data?.statusCounts[item] ?? "—"}</strong>
          </article>
        ))}
      </section>
      <section className="panel">
        <header className="panel-header"><div><h2>All requests</h2><p>{data ? `${data.total} total records` : "Filter and review student intake"}</p></div><button className="button button-secondary" type="button" disabled={!data || loading || exporting} onClick={() => void downloadCsv()}>{exporting ? "Exporting…" : "Download CSV"}</button></header>
        <span className="sr-only" role="status">{exporting ? "Exporting requests…" : ""}</span>
        {exportError && <p className="form-error" role="alert">{exportError}</p>}
        <form className="filter-row" onSubmit={applyFilters}>
          <input className="filter-control" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, career goal" aria-label="Search requests" />
          <select className="filter-control" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((item) => <option key={item} value={item}>{item.charAt(0).toUpperCase() + item.slice(1)}</option>)}
          </select>
          <select className="filter-control" value={requestType} onChange={(event) => setRequestType(event.target.value)} aria-label="Filter by request type">
            <option value="">All request types</option>
            {REQUEST_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <input className="filter-control" value={city} onChange={(event) => setCity(event.target.value)} placeholder="City / area" aria-label="Filter by city or area" />
          <button className="button" type="submit" disabled={loading}>{loading ? "Loading…" : "Apply filters"}</button>
        </form>
        {loading && <LoadingState message={data ? "Updating requests…" : "Loading requests…"} />}
        {error && <div className="error-state" role="alert">{error}{data && " Showing previous results."}<p><button className="button button-secondary" onClick={() => void load(retryPage)}>Try again</button></p></div>}
        {data && (
          <div aria-busy={loading}>
            {data.rows.length === 0 ? <div className="empty-state">No requests match these filters.</div>
              : (
                <>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead><tr><th>Student</th><th>Request</th><th>Location</th><th>Advisor</th><th>Status</th><th>Received</th></tr></thead>
                      <tbody>
                        {data.rows.map((row) => (
                          <tr key={row.id}>
                            <td><Link className="request-person" href={`/console/requests/${row.id}`}>{row.name}</Link><span className="table-sub">{row.language}</span></td>
                            <td>{row.request_type}</td>
                            <td>{row.city_area}</td>
                            <td>{row.provider_name ?? <span className="table-sub">Unassigned</span>}</td>
                            <td><span className="status-pill">{row.status}</span></td>
                            <td>{new Date(row.created_at).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <footer className="table-footer">
                    <span>Page {page} of {totalPages}</span>
                    <div className="pagination">
                      <button disabled={loading || page <= 1} onClick={() => void load(page - 1)}>Previous</button>
                      <button disabled={loading || page >= totalPages} onClick={() => void load(page + 1)}>Next</button>
                    </div>
                  </footer>
                </>
              )}
          </div>
        )}
      </section>
    </>
  );
}
