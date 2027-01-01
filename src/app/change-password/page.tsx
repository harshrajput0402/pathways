import { redirect } from "next/navigation";
import { PasswordChangeForm } from "@/components/PasswordChangeForm";
import { SiteHeader } from "@/components/SiteHeader";
import { getStaffSession } from "@/lib/auth";

export default async function ChangePasswordPage() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (!session.mustChangePassword) redirect("/console");

  return (
    <>
      <SiteHeader showRequest={false} />
      <main className="auth-page">
        <section className="auth-card">
          <span className="eyebrow">Secure your account</span>
          <h1>Set a new password.</h1>
          <p>For your protection, change the temporary password before opening the staff console.</p>
          <PasswordChangeForm />
        </section>
      </main>
    </>
  );
}
