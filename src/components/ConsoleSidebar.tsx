"use client";
// first
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

export function ConsoleSidebar({
  fullName,
  email,
  role,
}: {
  fullName: string;
  email: string;
  role: "admin" | "employee";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [navigating, startTransition] = useTransition();
  const [error, setError] = useState("");

  async function signOut() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Unable to sign out.");
      }
      startTransition(() => {
        router.replace("/login");
        router.refresh();
      });
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Unable to sign out.");
    } finally {
      setPending(false);
    }
  }

  return (
    <aside className="console-sidebar">
      <Link className="brand" href="/console">
        <span className="brand-mark" aria-hidden="true">P</span>
        Pathways Connect
      </Link>
      <span className="sidebar-label">Workspace</span>
      <Link className={`sidebar-link${pathname === "/console" ? " active" : ""}`} href="/console">▦ <span>Requests</span></Link>
      {role === "admin" && (
        <>
          <span className="sidebar-label">Administration</span>
          <Link className={`sidebar-link${pathname.startsWith("/console/staff") ? " active" : ""}`} href="/console/staff">♙ <span>Staff accounts</span></Link>
        </>
      )}
      <div className="sidebar-spacer" />
      <div className="sidebar-user">
        <strong>{fullName}</strong>
        <span>{email} · {role}</span>
      </div>
      <ThemeToggle />
      {error && <p className="form-error" role="alert">{error}</p>}
      <span className="sr-only" role="status">{pending || navigating ? "Signing out…" : ""}</span>
      <button className="logout-button" type="button" disabled={pending || navigating} onClick={signOut}>{pending || navigating ? "Signing out…" : "Sign out"}</button>
    </aside>
  );
}
