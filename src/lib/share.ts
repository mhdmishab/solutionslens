"use client";

import type { Company } from "@/data/companies";
import type { Track } from "@/data/tracks";
import { getBrief, jobFollowUps, sharedPoints, type Brief, type BriefNotes } from "@/lib/brief";
import { getClientBrief, readClientAi, type ClientBrief } from "@/lib/clientBrief";
import { digitsOnly, firstName, isE164, isValidEmail, normalizePhone } from "@/lib/format";
import { buildBriefPdf, pdfFileName } from "@/lib/pdf";
import type { Settings } from "@/lib/settings";
import { getRecord, updateRecord } from "@/lib/store";
import { buildTeamPdf, teamPdfFileName } from "@/lib/teamPdf";
import type { Channel, CompanyRecord, Contact, Status } from "@/lib/types";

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

export function notesOf(record: CompanyRecord, contacts: readonly Contact[] = record.contacts): BriefNotes {
  return {
    points: record.points,
    sharePoints: record.sharePoints,
    tags: record.tags,
    notes: record.notes,
    contacts,
    nextStep: record.nextStep,
  };
}

export type Outgoing = {
  track: Track;
  jobBrief: Brief | null;
  clientBrief: ClientBrief | null;
  contact: Contact | null;
  to: string;
  waDigits: string;
  subject: string;
  body: string;
  whatsapp: string;
  followUps: { day3: string; day10: string };
};

/** Messages for one person on one track, addressed to that contact. */
export function outgoingFor(
  company: Company,
  record: CompanyRecord,
  contact: Contact | null,
  track: Track,
  settings: Settings,
): Outgoing {
  const others = record.contacts.filter((c) => c !== contact);
  const notes = notesOf(record, contact ? [contact, ...others] : record.contacts);
  const name = contact ? firstName(contact.name) : "";
  const phone = contact ? normalizePhone(contact.phone) : "";
  const base = {
    track,
    contact,
    to: contact && isValidEmail(contact.email) ? contact.email.trim() : "",
    waDigits: isE164(phone) ? digitsOnly(phone) : "",
  };
  if (track === "job") {
    const b = getBrief(company, notes);
    return {
      ...base,
      jobBrief: b,
      clientBrief: null,
      subject: record.draftSubject || b.emailSubject,
      body: readdressEmail(record.draftBody || b.emailBody, name),
      whatsapp: readdressWhatsapp(record.draftWhatsapp || b.whatsappMessage, name),
      followUps: jobFollowUps(company, notes.contacts),
    };
  }
  const c = getClientBrief(company, notes, settings.team, readClientAi(record.ai));
  return {
    ...base,
    jobBrief: null,
    clientBrief: c,
    subject: record.draftSubject || c.emailSubject,
    body: readdressEmail(record.draftBody || c.emailBody, name),
    whatsapp: readdressWhatsapp(record.draftWhatsapp || c.whatsappMessage, name),
    followUps: c.followUps,
  };
}

/** Job track: your CV brief. Client track: the team's capabilities one-pager. */
export function makePdfFile(company: Company, out: Outgoing, record: CompanyRecord, settings: Settings): File {
  const points = sharedPoints(record);
  if (out.track === "client") {
    const doc = buildTeamPdf(company, settings.team, points);
    return new File([doc.output("blob")], teamPdfFileName(settings.team, company), { type: "application/pdf" });
  }
  const brief = out.jobBrief ?? getBrief(company, notesOf(record));
  const doc = buildBriefPdf(company, brief, points);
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

/** Logs a send. Moves an early-stage lead forward, never backwards. */
export function logSent(companyId: number, channel: Channel, track: Track): void {
  const rec = getRecord(companyId, track);
  const early: readonly Status[] = ["Not visited", "Met at booth"];
  const status: Status = early.includes(rec.status) ? (track === "job" ? "Follow-up sent" : "Introduced") : rec.status;
  updateRecord(companyId, { status, sent: [...rec.sent, { channel, at: new Date().toISOString() }] }, track);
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

export function downloadPdf(file: File): void {
  downloadFile(file);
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
