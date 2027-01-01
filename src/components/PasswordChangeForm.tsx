"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/PasswordInput";

export function PasswordChangeForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, setPending] = useState(false);
  const [navigating, startTransition] = useTransition();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword") ?? "");
    if (newPassword !== form.get("confirmPassword")) {
      setError("The new passwords do not match.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: form.get("currentPassword"),
          newPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Unable to change password.");
        return;
      }
      setSuccess("Password updated. Opening the staff console…");
      startTransition(() => {
        router.replace("/console");
        router.refresh();
      });
    } catch {
      setError("We couldn’t reach the server. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-note" role="status">{success}</p>}
      <div className="field"><label htmlFor="currentPassword">Current temporary password</label><PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" required /></div>
      <div className="field"><label htmlFor="newPassword">New password</label><PasswordInput id="newPassword" name="newPassword" minLength={12} maxLength={128} autoComplete="new-password" required /><span className="form-note">Use at least 12 characters.</span></div>
      <div className="field"><label htmlFor="confirmPassword">Confirm new password</label><PasswordInput id="confirmPassword" name="confirmPassword" minLength={12} maxLength={128} autoComplete="new-password" required /></div>
      <span className="sr-only" role="status">{pending ? "Updating password…" : ""}</span>
      <button className="button form-submit" type="submit" disabled={pending || navigating}>{pending ? "Updating…" : navigating ? "Opening console…" : "Set new password"}</button>
    </form>
  );
}
