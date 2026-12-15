import { NextRequest, NextResponse } from "next/server";
import {
  WHATSAPP_CONSENT_TEXT,
  WHATSAPP_CONSENT_VERSION,
  normaliseWhatsAppNumber,
} from "@/lib/whatsapp";

export const runtime = "nodejs";

interface ContactPayload {
  name: string;
  email: string;
  organisation?: string;
  inquiryType?: string;
  message: string;
  phone?: string;
  whatsappOptIn?: boolean;
  page?: string;
}

/**
 * Sends a visitor who ticked "OK to contact me on WhatsApp" to the n8n
 * "Website WhatsApp opt-in" workflow, which has Tara follow up on WhatsApp.
 *
 * Needs WHATSAPP_OPTIN_WEBHOOK_URL and WHATSAPP_OPTIN_WEBHOOK_KEY. When they
 * aren't set, nothing is sent and the enquiry still goes through as usual.
 * A failure here never fails the visitor's form.
 */
async function sendWhatsAppOptIn(lead: {
  name: string;
  email: string;
  organisation: string;
  inquiryType: string;
  message: string;
  whatsappNumber: string;
  page: string;
}): Promise<"sent" | "skipped" | "failed"> {
  const url = process.env.WHATSAPP_OPTIN_WEBHOOK_URL;
  const key = process.env.WHATSAPP_OPTIN_WEBHOOK_KEY;
  if (!url || !key) return "skipped";

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Optin-Key": key },
      body: JSON.stringify({
        ...lead,
        whatsappOptIn: true,
        consentText: WHATSAPP_CONSENT_TEXT,
        consentVersion: WHATSAPP_CONSENT_VERSION,
        consentAt: new Date().toISOString(),
        source: "paravyomatech.com contact form",
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as ContactPayload;
  const { name, email, organisation, inquiryType, message } = body;

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const phoneRaw = (body.phone ?? "").toString().slice(0, 40);
  const whatsappNumber = phoneRaw ? normaliseWhatsAppNumber(phoneRaw) : null;
  // Only a ticked box counts as consent; the box is unticked by default.
  const whatsappOptIn = body.whatsappOptIn === true && !!whatsappNumber;

  if (body.whatsappOptIn === true && !whatsappNumber) {
    return NextResponse.json(
      { error: "A valid WhatsApp number is needed to opt in." },
      { status: 400 }
    );
  }

  if (whatsappOptIn && whatsappNumber) {
    await sendWhatsAppOptIn({
      name: name.trim(),
      email: email.trim(),
      organisation: organisation?.trim() || "",
      inquiryType: inquiryType || "General",
      message: message.trim().slice(0, 2000),
      whatsappNumber,
      page: (body.page ?? "").toString().slice(0, 200),
    });
  }

  const webhookUrl = process.env.MAKE_WEBHOOK_URL;

  if (!webhookUrl) {
    // No webhook configured yet — client falls back to mailto
    return NextResponse.json({ ok: true, fallback: true });
  }

  const subject = inquiryType || "General Inquiry";

  const payload = {
    subject,
    to: process.env.CONTACT_EMAIL ?? "info@paravyomatech.com",
    name,
    email,
    organisation: organisation || "",
    inquiryType: inquiryType || "General",
    message,
    phone: phoneRaw,
    whatsappOptIn,
  };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return NextResponse.json({ error: "Upstream webhook failed." }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not reach webhook." }, { status: 500 });
  }
}
