import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div>
            <span className="eyebrow">Education to opportunity, across borders</span>
            <h1>Make your next step <span>feel clearer.</span></h1>
            <p className="hero-copy">
              Tell us where you want to go. Our team connects education and digital infrastructure
              to help make international career paths clearer, better prepared, and more predictable.
            </p>
            <div className="hero-actions">
              <Link className="button" href="/request">Share your goals <span aria-hidden="true">→</span></Link>
              <a className="button button-secondary" href="#mission">Our mission</a>
            </div>
          </div>
          <aside className="hero-card">
            <div className="hero-card-label"><span>Your pathway</span><span>01 — 03</span></div>
            <h2>One request. A more considered next step.</h2>
            <p>Start with what you need. A member of our team will review your request and follow up.</p>
            <div className="path-steps">
              <div className="path-step"><span className="step-number">01</span><span><strong>Share your direction</strong><span>Tell us about your goals and interests.</span></span></div>
              <div className="path-step"><span className="step-number">02</span><span><strong>Connect with support</strong><span>Our team reviews and routes your request.</span></span></div>
              <div className="path-step"><span className="step-number">03</span><span><strong>Plan what comes next</strong><span>Move forward with a clearer pathway.</span></span></div>
            </div>
          </aside>
        </section>
        <section className="mission-band" id="mission">
          <div className="mission-inner">
            <h2>A world where talent and opportunity can meet across borders.</h2>
            <div className="mission-copy">
              <p><strong>Our vision</strong><br />A world of work where people can develop their abilities across borders and employers can reach the right talent.</p>
              <p><strong>Our mission</strong><br />We connect education and digital infrastructure so international career paths become clearer, better prepared, and more predictable.</p>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer"><span>Pathways Connect</span><span>Student requests · Global support</span></footer>
    </>
  );
}
