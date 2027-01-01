"use client";
// track request

import { useState } from "react";

export function TrackRequestForm() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = String(new FormData(event.currentTarget).get("id") ?? "").trim();
    setStatus("");
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to check request status.");
      setStatus(result.status);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to check request status.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="field">
        <label htmlFor="tracking-id">Reference ID</label>
        <input id="tracking-id" name="id" required maxLength={36} autoComplete="off" />
      </div>
      <span className="sr-only" role="status">{pending ? "Checking request status…" : ""}</span>
      <button className="button form-submit" type="submit" disabled={pending}>{pending ? "Checking…" : "Check status"}</button>
      {status && <p className="form-note" role="status">Current status: <strong className="status-pill">{status}</strong></p>}
    </form>
  );
}
