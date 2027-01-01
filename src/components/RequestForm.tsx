"use client";

// request form 
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { REQUEST_TYPES, requestSchema } from "@/lib/validation";

type RequestInput = z.input<typeof requestSchema>;
type RequestValues = z.output<typeof requestSchema>;

export function RequestForm() {
  const [requestId, setRequestId] = useState("");
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RequestInput, unknown, RequestValues>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      name: "",
      phone: "",
      requestType: undefined,
      cityArea: "",
      preferredDate: "",
      language: "English",
      educationLevel: "",
      targetCountry: "",
      careerGoal: "",
      notes: "",
    },
  });

  async function submit(data: RequestValues) {
    setServerError("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok) {
        setServerError(result.error || "We couldn’t submit your request. Please try again.");
        return;
      }
      setRequestId(result.id);
    } catch {
      setServerError("We couldn’t reach the server. Check your connection and try again.");
    }
  }

  if (requestId) {
    return (
      <section className="success-card" role="status">
        <div className="success-icon" aria-hidden="true">✓</div>
        <span className="eyebrow">Request received</span>
        <h1>Thank you for sharing your goals.</h1>
        <p>Our team will review your request. Keep this reference ID private; anyone with it can check the status.</p>
        <code className="request-id">{requestId}</code>
        <p><a className="button" href="/track">Track your request</a></p>
        <p><a className="button button-secondary" href="/">Back to Pathways Connect</a></p>
      </section>
    );
  }

  return (
    <form className="form-card" onSubmit={handleSubmit(submit)} noValidate>
      {serverError && <p className="form-error" role="alert">{serverError}</p>}
      <div className="form-grid">
        <Field label="Full name" error={errors.name?.message}>
          <input autoComplete="name" {...register("name")} placeholder="Your name" />
        </Field>
        <Field label="Phone number" error={errors.phone?.message}>
          <input autoComplete="tel" type="tel" {...register("phone")} placeholder="+1 555 0100" />
        </Field>
        <Field label="What would you like help with?" error={errors.requestType?.message}>
          <select {...register("requestType")} defaultValue="">
            <option value="" disabled>Select a request type</option>
            {REQUEST_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </Field>
        <Field label="City / area" error={errors.cityArea?.message}>
          <input autoComplete="address-level2" {...register("cityArea")} placeholder="City, region, or country" />
        </Field>
        <Field label="Education level (optional)" error={errors.educationLevel?.message}>
          <input {...register("educationLevel")} placeholder="e.g. Undergraduate, recent graduate" />
        </Field>
        <Field label="Target country (optional)" error={errors.targetCountry?.message}>
          <input {...register("targetCountry")} placeholder="Where are you considering?" />
        </Field>
        <Field label="Preferred contact date (optional)" error={errors.preferredDate?.message}>
          <input type="date" {...register("preferredDate")} />
        </Field>
        <Field label="Preferred language" error={errors.language?.message}>
          <select {...register("language")}>
            <option value="English">English</option>
            <option value="Hindi">हिंदी</option>
          </select>
        </Field>
        <Field label="Your career or education goal (optional)" error={errors.careerGoal?.message} full>
          <textarea {...register("careerGoal")} maxLength={1000} placeholder="What are you hoping to explore or achieve?" />
        </Field>
        <Field label="Anything else we should know? (optional)" error={errors.notes?.message} full>
          <textarea {...register("notes")} maxLength={2000} placeholder="Add context that will help us support you." />
        </Field>
      </div>
      <p className="form-note">Your details are shared with our staff so they can respond to your request. Please don’t include sensitive identity or financial information.</p>
      <span className="sr-only" role="status">{isSubmitting ? "Sending request…" : ""}</span>
      <button className="button form-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Sending request…" : "Send student request"}
      </button>
    </form>
  );
}

function Field({
  label,
  error,
  full,
  children,
}: {
  label: string;
  error?: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`field${full ? " field-full" : ""}`}>
      <label className="field-control-label">{label}{children}</label>
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}
