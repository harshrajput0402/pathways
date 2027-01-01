"use client";
// second
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PasswordInput } from "@/components/PasswordInput";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [navigating, startTransition] = useTransition();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Unable to sign in.");
        return;
      }
      startTransition(() => {
        router.replace(result.user.mustChangePassword ? "/change-password" : "/console");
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
      <div className="field">
        <label htmlFor="email">Work email</label>
        <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" required maxLength={128} />
      </div>
      <p className="form-note">Forgot your password? Contact an administrator for a reset.</p>
      <span className="sr-only" role="status">{pending || navigating ? "Signing in…" : ""}</span>
      <button className="button form-submit" type="submit" disabled={pending || navigating}>
        {pending || navigating ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
