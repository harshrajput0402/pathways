"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { LoadingState } from "@/components/LoadingState";

type RequestDetailsData = {
  request: {
    id: string;
    name: string;
    phone: string;
    request_type: string;
    city_area: string;
    preferred_date: string | null;
    language: string;
    education_level: string | null;
    target_country: string | null;
    career_goal: string | null;
    notes: string | null;
    status: "new" | "contacted" | "matched" | "closed";
    created_at: string;
    active_provider_id: string | null;
    active_provider_name: string | null;
    active_provider_active?: boolean | null;
  };
  events: Array<{
    id: string;
    event_type: string;
    previous_status: string | null;
    new_status: string | null;
    previous_provider_name: string | null;
    new_provider_name: string | null;
    created_at: string;
    actor_name: string | null;
  }>;
};
type Provider = { id: string; full_name: string; specializations: string[]; languages: string[] };

const NEXT_STATUS: Record<RequestDetailsData["request"]["status"], string | null> = {
  new: "contacted",
  contacted: "matched",
  matched: "closed",
  closed: null,
};

export function RequestDetails({ requestId }: { requestId: string }) {
  const [data, setData] = useState<RequestDetailsData | null>(null);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<"status" | "advisor" | null>(null);
  const [stale, setStale] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [requestResponse, providerResponse] = await Promise.all([
        fetch(`/api/requests/${requestId}`),
        fetch("/api/providers"),
      ]);
      const requestResult = await requestResponse.json();
      const providerResult = await providerResponse.json();
      if (!requestResponse.ok) throw new Error(requestResult.error || "Unable to load request.");
      if (!providerResponse.ok) throw new Error(providerResult.error || "Unable to load advisors.");
      setData(requestResult);
      setSelectedProvider(requestResult.request.active_provider_id ?? "");
      setProviders(providerResult.providers);
      setStale(false);
      return true;
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to load request.");
      return false;
    } finally {
      setLoading(false);
    }
  }, [requestId]);

  useEffect(() => { void load(); }, [load]);

  async function update(input: { status?: string; providerId?: string | null }) {
    setPending(input.status ? "status" : "advisor");
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save changes.");
      if (await load()) {
        setMessage("Request updated.");
      } else {
        setStale(true);
        setError("Changes were saved, but the latest details could not be loaded. Please retry before making another change.");
      }
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to save changes.");
    } finally {
      setPending(null);
    }
  }

  if (loading && !data) return <LoadingState message="Loading request details…" />;
  if (error && !data) return <div className="error-state" role="alert">{error}<p><button className="button button-secondary" onClick={() => void load()}>Try again</button></p></div>;
  if (!data) return null;

  const request = data.request;
  const nextStatus = NEXT_STATUS[request.status];
  const isClosed = request.status === "closed";
  const currentProvider = request.active_provider_id ?? "";

  return (
    <>
      <Link className="back-link" href="/console">← All requests</Link>
      <div className="console-topline">
        <div><span className="eyebrow">Request details</span><h1>{request.name}</h1><p>{request.request_type} · Received {new Date(request.created_at).toLocaleString()}</p></div>
        <span className="status-pill">{request.status}</span>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-note" role="status">{message}</p>}
      {stale && <p><button className="button button-secondary" disabled={loading} onClick={() => void load()}>Reload details</button></p>}
      <p className="sr-only" role="status">{pending === "status" ? "Updating status…" : pending === "advisor" ? "Saving advisor…" : loading ? "Refreshing request details…" : ""}</p>
      <div className="detail-grid">
        <div className="panel">
          <section className="detail-card">
            <h2>Student information</h2>
            <div className="detail-fields">
              <DetailField label="Phone" value={request.phone} />
              <DetailField label="Preferred language" value={request.language} />
              <DetailField label="City / area" value={request.city_area} />
              <DetailField label="Preferred date" value={request.preferred_date ? new Date(`${request.preferred_date}T00:00:00`).toLocaleDateString() : "Not specified"} />
              <DetailField label="Education level" value={request.education_level || "Not specified"} />
              <DetailField label="Target country" value={request.target_country || "Not specified"} />
              <DetailField label="Career or education goal" value={request.career_goal || "Not specified"} wide />
              <DetailField label="Additional notes" value={request.notes || "No additional notes"} wide />
            </div>
          </section>
          <section className="detail-card">
            <h2>Request activity</h2>
            <div className="timeline">
              {data.events.map((event) => <TimelineEvent key={event.id} event={event} />)}
              {data.events.length === 0 && <span className="table-sub">No activity recorded.</span>}
            </div>
          </section>
        </div>
        <div className="panel">
          <section className="detail-card">
            <h2>Coordinate support</h2>
            <div className="action-form">
              <div className="field">
                <label htmlFor="advisor">Assigned advisor</label>
                <select id="advisor" value={selectedProvider} onChange={(event) => setSelectedProvider(event.target.value)} disabled={isClosed || !!pending || loading || stale}>
                  <option value="">No advisor assigned</option>
                  {request.active_provider_id && !providers.some((provider) => provider.id === request.active_provider_id) && (
                    <option value={request.active_provider_id}>{request.active_provider_name ?? "Inactive advisor"} (inactive)</option>
                  )}
                  {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.full_name}</option>)}
                </select>
              </div>
              <button
                className="button button-secondary"
                disabled={isClosed || !!pending || loading || stale || selectedProvider === currentProvider || (request.status === "matched" && !selectedProvider)}
                onClick={() => void update({ providerId: selectedProvider || null })}
              >
                {pending === "advisor" ? "Saving advisor…" : "Save advisor"}
              </button>
              <div className="field">
                <label htmlFor="next-status">Status</label>
                <select id="next-status" value="" disabled={!nextStatus || !!pending || loading || stale} onChange={(event) => event.target.value && void update({ status: event.target.value })}>
                  <option value="">{pending === "status" ? "Updating status…" : isClosed ? "Closed" : "Choose next status"}</option>
                  {nextStatus && <option value={nextStatus}>{nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}</option>}
                </select>
              </div>
              {request.status === "contacted" && !currentProvider && <span className="table-sub">Assign an advisor before moving this request to matched.</span>}
              {isClosed && <span className="table-sub">Closed requests can’t be reopened or reassigned.</span>}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

function DetailField({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return <div className={`detail-field${wide ? " detail-field-wide" : ""}`}><span>{label}</span><strong>{value}</strong></div>;
}

function TimelineEvent({ event }: { event: RequestDetailsData["events"][number] }) {
  let title = "Request received";
  if (event.event_type === "status_changed") title = `Status changed: ${event.previous_status} → ${event.new_status}`;
  if (event.event_type === "provider_assigned") {
    title = event.new_provider_name
      ? `Advisor assigned: ${event.new_provider_name}`
      : `Advisor assignment ended: ${event.previous_provider_name ?? "advisor"}`;
  }
  return (
    <div className="timeline-item">
      <span className="timeline-dot" />
      <div><strong>{title}</strong><span>{event.actor_name ? `By ${event.actor_name} · ` : ""}{new Date(event.created_at).toLocaleString()}</span></div>
    </div>
  );
}
