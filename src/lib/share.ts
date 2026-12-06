"use client";

import type { Company } from "@/data/companies";
import { getBrief, sharedPoints, type Brief } from "@/lib/brief";
import { digitsOnly, firstName, isE164, isValidEmail, normalizePhone } from "@/lib/format";
import { buildBriefPdf, pdfFileName } from "@/lib/pdf";
import { getRecord, updateRecord } from "@/lib/store";
import type { Channel, CompanyRecord, Contact } from "@/lib/types";

/** Re-address a generated or edited greeting to `name`. */
export function readdressEmail(text: string, name: string): string {
  return name ? text.replace(/^(Hi [^,\n]+,|Hello,)/, `Hi ${name},`) : text;
}
export function readdressWhatsapp(text: string, name: string): string {
  return name ? text.replace(/^Hi( [^,\n]+)?, it's/, `Hi ${name}, it's`) : text;
}

export function hasDetails(c: Contact): boolean {
  return Boolean(c.name.trim() || c.email.trim() || c.phone.trim());
}

export type Outgoing = {
  brief: Brief;
  contact: Contact | null;
  to: string;
  waDigits: string;
  subject: string;
  body: string;
  whatsapp: string;
};

/**
 * Messages for one person at a company: the brief is generated with that
 * contact first, and any edited drafts are re-addressed to them.
 */
export function outgoingFor(company: Company, record: CompanyRecord, contact: Contact | null): Outgoing {
  const others = record.contacts.filter((c) => c !== contact);
  const contacts = contact ? [contact, ...others] : record.contacts;
  const brief = getBrief(company, {
    points: record.points,
    sharePoints: record.sharePoints,
    tags: record.tags,
    notes: record.notes,
    contacts,
    nextStep: record.nextStep,
  });
  const name = contact ? firstName(contact.name) : "";
  const phone = contact ? normalizePhone(contact.phone) : "";
  return {
    brief,
    contact,
    to: contact && isValidEmail(contact.email) ? contact.email.trim() : "",
    waDigits: isE164(phone) ? digitsOnly(phone) : "",
    subject: record.draftSubject || brief.emailSubject,
    body: readdressEmail(record.draftBody || brief.emailBody, name),
    whatsapp: readdressWhatsapp(record.draftWhatsapp || brief.whatsappMessage, name),
  };
}

export function makePdfFile(company: Company, brief: Brief, record: CompanyRecord): File {
  const doc = buildBriefPdf(company, brief, sharedPoints(record));
  return new File([doc.output("blob")], pdfFileName(company), { type: "application/pdf" });
}

export function gmailUrl(to: string, subject: string, body: string): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
export function mailtoUrl(to: string, subject: string, body: string): string {
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
export function waUrl(digits: string, text: string): string {
  return digits ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function logSent(companyId: number, channel: Channel): void {
  updateRecord(companyId, {
    status: "Follow-up sent",
    sent: [...getRecord(companyId).sent, { channel, at: new Date().toISOString() }],
  });
}

function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export type SendResult = "shared" | "cancelled" | "fallback" | "failed";

/**
 * Sends the PDF with the message through the phone's share sheet (pick WhatsApp
 * or Gmail there). The message is also copied to the clipboard because some
 * apps (notably WhatsApp on iPhone) drop the text when a file is attached.
 *
 * Without file sharing (most desktops): downloads the PDF and opens the
 * pre-filled chat / compose window so the PDF can be attached by hand.
 */
export async function sendWithPdf(opts: {
  file: File;
  title: string;
  text: string;
  /** Opened when files can't be shared (PDF is downloaded instead). */
  fallbackUrl?: string;
  /** Copied to the clipboard first; defaults to `text`. Empty string = copy nothing. */
  clipboard?: string;
}): Promise<SendResult> {
  const { file, title, text, fallbackUrl } = opts;
  const toCopy = opts.clipboard ?? text;
  if (toCopy) {
    try {
      void navigator.clipboard?.writeText(toCopy).catch(() => undefined);
    } catch {
      /* clipboard is best effort */
    }
  }
  const canShare =
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] });
  if (canShare) {
    try {
      await navigator.share({ files: [file], title, text });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      return "failed";
    }
  }
  downloadFile(file);
  if (fallbackUrl) window.open(fallbackUrl, "_blank", "noopener,noreferrer");
  return "fallback";
}

export const SEND_RESULT_MESSAGE: Record<SendResult, string> = {
  shared: "Sent ✓ and logged.",
  cancelled: "Cancelled — nothing sent.",
  fallback: "PDF downloaded and chat opened — attach the PDF there, then tap Mark as sent.",
  failed: "Couldn't open the share sheet. PDF not sent.",
};
