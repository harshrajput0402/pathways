"use client";

import { useCallback, useEffect, useState } from "react";
import { LoadingState } from "@/components/LoadingState";

type StaffRow = {
  id: string;
  full_name: string;
  email: string;
  role: "admin" | "employee";
  created_at: string;
  disabled_at: string | null;
};

export function StaffManager() {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/staff");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load staff accounts.");
      setStaff(result.staff);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to load staff accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function createStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("create");
    setError("");
    setSuccess("");
    setTemporaryPassword("");
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.get("fullName"),
          email: form.get("email"),
          role: form.get("role"),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to create account.");
      setTemporaryPassword(result.temporaryPassword);
      setSuccess(`Created ${result.staff.role} account for ${result.staff.email}.`);
      formElement.reset();
      await load();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to create account.");
    } finally {
      setPending(null);
    }
  }

  async function resetPassword(user: StaffRow) {
    if (!window.confirm(`Reset the password for ${user.email}? Existing sessions will be signed out.`)) return;
    setPending(user.id);
    setError("");
    setSuccess("");
    setTemporaryPassword("");
    try {
      const response = await fetch(`/api/staff/${user.id}/reset-password`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to reset password.");
      setTemporaryPassword(result.temporaryPassword);
      setSuccess(`Reset password for ${user.email}.`);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to reset password.");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <div className="console-topline">
        <div><span className="eyebrow">Administration</span><h1>Staff accounts</h1><p>Create employee and administrator sign-ins. Public registration is disabled.</p></div>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <p className="sr-only" role="status">{pending === "create" ? "Creating account…" : pending ? "Resetting password…" : ""}</p>
      <section className="panel">
        <header className="panel-header"><div><h2>Create a staff account</h2><p>New staff must replace their temporary password at first sign-in.</p></div></header>
        <form className="staff-form" onSubmit={createStaff}>
          <div className="field"><label htmlFor="fullName">Full name</label><input id="fullName" name="fullName" required maxLength={120} /></div>
          <div className="field"><label htmlFor="staffEmail">Work email</label><input id="staffEmail" name="email" type="email" required maxLength={254} /></div>
          <div className="field"><label htmlFor="staffRole">Role</label><select id="staffRole" name="role"><option value="employee">Employee</option><option value="admin">Admin</option></select></div>
          <button className="button" type="submit" disabled={!!pending}>{pending === "create" ? "Creating…" : "Create account"}</button>
        </form>
        {temporaryPassword && (
          <div className="password-once" role="status">
            <strong>{success} Copy this temporary password now; it won’t be shown again.</strong>
            <code>{temporaryPassword}</code>
          </div>
        )}
        {loading && <LoadingState message="Loading staff accounts…" />}
        {!loading && error && staff.length === 0 && <div className="error-state"><button className="button button-secondary" onClick={() => void load()}>Try again</button></div>}
        {staff.length === 0 ? (!loading && !error && <div className="empty-state">No staff accounts were found.</div>)
            : (
              <div className="table-wrap" aria-busy={loading}>
                <table className="data-table">
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Created</th><th>Account</th><th>Actions</th></tr></thead>
                  <tbody>{staff.map((user) => (
                    <tr key={user.id}>
                      <td>{user.full_name}</td><td>{user.email}</td><td>{user.role}</td>
                      <td>{new Date(user.created_at).toLocaleDateString()}</td>
                      <td>{user.disabled_at ? "Disabled" : "Active"}</td>
                      <td><button className="button button-secondary" disabled={!!pending || !!user.disabled_at} onClick={() => void resetPassword(user)}>{pending === user.id ? "Resetting…" : "Reset password"}</button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
        <div className="staff-table-note">Temporary passwords are generated securely, displayed once, and stored only as password hashes.</div>
      </section>
    </>
  );
}
