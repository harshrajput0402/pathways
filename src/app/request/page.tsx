import Link from "next/link";
import { RequestForm } from "@/components/RequestForm";
import { SiteHeader } from "@/components/SiteHeader";

export default function RequestPage() {
  return (
    <>
      <SiteHeader showRequest={false} />
      <main className="form-page">
        <Link className="back-link" href="/">← Back to home</Link>
        <div className="form-intro">
          <span className="eyebrow">Student intake</span>
          <h1>Start with what you’re working toward.</h1>
          <p>Share a few details so our team can understand your goals and follow up with relevant support.</p>
        </div>
        <RequestForm />
      </main>
    </>
  );
}
