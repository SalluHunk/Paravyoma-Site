"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  WHATSAPP_CONSENT_TEXT,
  WHATSAPP_CONSENT_VERSION,
  normaliseWhatsAppNumber,
} from "@/lib/whatsapp";

export type InquiryType =
  | ""
  | "General"
  | "Schedule Consultation"
  | "Project Inquiry"
  | "Partnership Inquiry"
  | "Support Ticket";

interface ContactFormProps {
  /** Controlled inquiry type — set from the inquiry-type cards */
  inquiryType?: InquiryType;
  onInquiryTypeChange?: (type: InquiryType) => void;
  /** Fallback email address used if the API route returns fallback:true */
  email: string;
}

interface FieldError {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

function validate(fields: {
  name: string;
  email: string;
  phone: string;
  whatsappOptIn: boolean;
  message: string;
}): FieldError {
  const errors: FieldError = {};
  if (!fields.name.trim()) errors.name = "Name is required.";
  if (!fields.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (fields.whatsappOptIn) {
    if (!fields.phone.trim()) {
      errors.phone = "Add your WhatsApp number so we can reach you there.";
    } else if (!normaliseWhatsAppNumber(fields.phone)) {
      errors.phone = "Please enter a valid number, with country code if outside India.";
    }
  } else if (fields.phone.trim() && !normaliseWhatsAppNumber(fields.phone)) {
    errors.phone = "Please enter a valid number, with country code if outside India.";
  }
  if (!fields.message.trim()) errors.message = "Message is required.";
  return errors;
}

export function ContactForm({
  inquiryType: externalType,
  onInquiryTypeChange,
  email,
}: ContactFormProps) {
  const [name, setName] = React.useState("");
  const [emailVal, setEmailVal] = React.useState("");
  const [org, setOrg] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [whatsappOptIn, setWhatsappOptIn] = React.useState(false);
  const [inquiry, setInquiry] = React.useState<InquiryType>(
    externalType ?? ""
  );
  const [message, setMessage] = React.useState("");
  const [errors, setErrors] = React.useState<FieldError>({});
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    if (externalType !== undefined) setInquiry(externalType);
  }, [externalType]);

  function handleInquiryChange(val: InquiryType) {
    setInquiry(val);
    onInquiryTypeChange?.(val);
  }

  const [submitting, setSubmitting] = React.useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errs = validate({ name, email: emailVal, phone, whatsappOptIn, message });
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: emailVal,
          organisation: org,
          inquiryType: inquiry,
          message,
          phone,
          whatsappOptIn,
          whatsappConsentText: whatsappOptIn ? WHATSAPP_CONSENT_TEXT : "",
          whatsappConsentVersion: whatsappOptIn ? WHATSAPP_CONSENT_VERSION : "",
          page: typeof window !== "undefined" ? window.location.pathname : "",
        }),
      });

      const data = (await res.json()) as { ok?: boolean; fallback?: boolean; error?: string };

      if (!res.ok || data.error) {
        // Server-side error — fall back to mailto so no enquiry is lost
        openMailto();
      } else if (data.fallback) {
        // No webhook configured yet — open mailto
        openMailto();
      }

      setSubmitted(true);
    } catch {
      // Network error — open mailto so no enquiry is lost
      openMailto();
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  function openMailto() {
    const subject = encodeURIComponent(inquiry || "General Inquiry");
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${emailVal}\nPhone: ${phone || "—"}\nOK to contact on WhatsApp: ${whatsappOptIn ? "Yes" : "No"}\nOrganisation: ${org || "—"}\nInquiry type: ${inquiry || "General"}\n\n${message}`
    );
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, "_blank");
  }

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-brand/20 bg-card p-10 text-center shadow-soft">
        <CheckCircle2 className="size-12 text-brand" />
        <h3 className="font-display text-xl font-semibold text-foreground">
          Your message is on its way
        </h3>
        <p className="text-muted-foreground">
          {whatsappOptIn
            ? "We\u2019ll be in touch within one business day. Tara, our AI assistant, will also send you a WhatsApp message."
            : "We\u2019ll be in touch within one business day."}
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setSubmitted(false);
            setName("");
            setEmailVal("");
            setOrg("");
            setPhone("");
            setWhatsappOptIn(false);
            setInquiry("");
            setMessage("");
            setErrors({});
          }}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-border bg-card p-7 shadow-soft lg:p-8"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" required error={errors.name}>
          <Input
            id="contact-name"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-describedby={errors.name ? "contact-name-err" : undefined}
            aria-invalid={!!errors.name}
          />
          {errors.name ? (
            <FieldErrorText id="contact-name-err">{errors.name}</FieldErrorText>
          ) : null}
        </Field>

        <Field label="Email" required error={errors.email}>
          <Input
            id="contact-email"
            type="email"
            placeholder="you@company.com"
            value={emailVal}
            onChange={(e) => setEmailVal(e.target.value)}
            aria-describedby={errors.email ? "contact-email-err" : undefined}
            aria-invalid={!!errors.email}
          />
          {errors.email ? (
            <FieldErrorText id="contact-email-err">
              {errors.email}
            </FieldErrorText>
          ) : null}
        </Field>
      </div>

      <Field label="Organisation">
        <Input
          id="contact-organisation"
          placeholder="Company or organisation (optional)"
          value={org}
          onChange={(e) => setOrg(e.target.value)}
        />
      </Field>

      <Field label="Phone / WhatsApp" error={errors.phone}>
        <Input
          id="contact-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91 98765 43210 (optional)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-describedby={errors.phone ? "contact-phone-err" : undefined}
          aria-invalid={!!errors.phone}
        />
        {errors.phone ? (
          <FieldErrorText id="contact-phone-err">{errors.phone}</FieldErrorText>
        ) : null}
      </Field>

      <Field label="Inquiry type">
        <Select
          id="contact-inquiry-type"
          value={inquiry}
          onChange={(e) => handleInquiryChange(e.target.value as InquiryType)}
          aria-label="Inquiry type"
        >
          <option value="">Select an inquiry type</option>
          <option value="General">General</option>
          <option value="Schedule Consultation">Schedule Consultation</option>
          <option value="Project Inquiry">Project Inquiry</option>
          <option value="Partnership Inquiry">Partnership Inquiry</option>
          <option value="Support Ticket">Support Ticket</option>
        </Select>
      </Field>

      <Field label="Message" required error={errors.message}>
        <Textarea
          id="contact-message"
          placeholder="Tell us about your project, challenge, or question…"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-describedby={errors.message ? "contact-msg-err" : undefined}
          aria-invalid={!!errors.message}
        />
        {errors.message ? (
          <FieldErrorText id="contact-msg-err">{errors.message}</FieldErrorText>
        ) : null}
      </Field>

      <label
        htmlFor="contact-whatsapp-optin"
        className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground"
      >
        <input
          id="contact-whatsapp-optin"
          type="checkbox"
          checked={whatsappOptIn}
          onChange={(e) => setWhatsappOptIn(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-brand"
        />
        <span>
          <span className="font-medium text-foreground">
            OK to contact me on WhatsApp about this enquiry.
          </span>{" "}
          Tara, Paravyoma&rsquo;s AI assistant, may message me and, if I accept
          in WhatsApp, call me. I can reply STOP at any time. See our{" "}
          <a href="/privacy" className="text-brand hover:underline">
            privacy policy
          </a>
          .
        </span>
      </label>

      <Button type="submit" variant="brand" size="lg" className="w-full" disabled={submitting}>
        {submitting ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}

function Field({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className={cn(error && "text-destructive")}>
        {label}
        {required ? (
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
    </div>
  );
}

function FieldErrorText({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  return (
    <p id={id} role="alert" className="text-xs font-medium text-destructive">
      {children}
    </p>
  );
}
