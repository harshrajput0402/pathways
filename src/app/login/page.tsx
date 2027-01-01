import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { SiteHeader } from "@/components/SiteHeader";
import { getStaffSession } from "@/lib/auth";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect(session.mustChangePassword ? "/change-password" : "/console");

  return (
    <>
      <SiteHeader showRequest={false} />
      <main className="auth-page">
        <section className="auth-card">
          <span className="eyebrow">Staff workspace</span>
          <h1>Welcome back.</h1>
          <p>Sign in to review student requests and coordinate support.</p>
          <LoginForm />
        </section>
      </main>
    </>
  );
}
