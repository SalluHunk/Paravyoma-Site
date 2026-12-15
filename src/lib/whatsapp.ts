/**
 * WhatsApp opt-in helpers shared by the contact form and /api/contact.
 *
 * The consent wording is sent with every opt-in and stored with the lead, so
 * we can always show exactly what the visitor agreed to. If you change the
 * wording, bump CONSENT_VERSION.
 */
export const WHATSAPP_CONSENT_VERSION = "2026-12-15";

export const WHATSAPP_CONSENT_TEXT =
  "OK to contact me on WhatsApp about this enquiry. Tara, Paravyoma's AI assistant, may message me and, if I accept in WhatsApp, call me. I can reply STOP at any time.";

/**
 * Turns what a visitor typed into WhatsApp's ID format: country code and
 * digits only (e.g. 919876543210). A bare 10-digit number is taken as Indian.
 * Returns null when it can't be a valid number.
 */
export function normaliseWhatsAppNumber(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);
  else if (!trimmed.startsWith("+")) {
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    if (digits.length === 10) digits = `91${digits}`;
  }
  if (digits.length < 10 || digits.length > 15) return null;
  if (digits.startsWith("0")) return null;
  return digits;
}

export function whatsappChatUrl(number: string, text?: string): string {
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
