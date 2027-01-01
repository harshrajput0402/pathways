import { SiteHeader } from "@/components/SiteHeader";
import { TrackRequestForm } from "@/components/TrackRequestForm";

export default function TrackPage() {
  return (
    <>
      <SiteHeader />
      <main className="auth-page">
        <section className="auth-card">
          <span className="eyebrow">Student request</span>
          <h1>Track your request.</h1>
          <p>Enter the reference ID you received when you submitted your request. Keep it private.</p>
          <TrackRequestForm />
        </section>
      </main>
    </>
  );
}
