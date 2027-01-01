import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteHeader({ showRequest = true }: { showRequest?: boolean }) {
  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <span className="brand-mark" aria-hidden="true">P</span>
        Pathways Connect
      </Link>
      <div className="header-actions">
        {showRequest && <Link className="text-link" href="/request">Send a request</Link>}
        <Link className="text-link" href="/track">Track request</Link>
        <Link className="text-link" href="/login">Staff sign in</Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
