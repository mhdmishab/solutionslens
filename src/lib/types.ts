export const STATUSES = ["Not visited", "Met at booth", "Office visit booked", "Follow-up sent"] as const;
export type Status = (typeof STATUSES)[number];

export const TAGS = [
  "Hiring now (AI/Full-Stack)",
  "Asked for CV/portfolio",
  "Office visit agreed",
  "Needs UAE PDPL/cloud help",
  "Needs M365/WhatsApp integration",
  "Follow up next week",
] as const;
export type Tag = (typeof TAGS)[number];

export type Channel = "gmail" | "mailto" | "copy-email" | "whatsapp" | "copy-whatsapp" | "pdf";

export type Contact = {
  name: string;
  role: string;
  email: string;
  /** E.164, e.g. +971501234567 */
  phone: string;
};

export type SentLog = { channel: Channel; at: string };

export type CompanyRecord = {
  contacts: Contact[];
  /** Bullet points about the company, captured at the booth. */
  points: string[];
  /** Include the key points in email, WhatsApp and the PDF. */
  sharePoints: boolean;
  tags: Tag[];
  notes: string;
  /** datetime-local value, e.g. 2026-12-15T10:00 */
  nextStep: string;
  status: Status;
  sent: SentLog[];
  /** Edited drafts; empty string = use the generated text. */
  draftSubject: string;
  draftBody: string;
  draftWhatsapp: string;
  updatedAt: string;
};

export const MAX_CONTACTS = 3;

export function emptyContact(): Contact {
  return { name: "", role: "", email: "", phone: "" };
}

export function emptyRecord(): CompanyRecord {
  return {
    contacts: [emptyContact()],
    points: [],
    sharePoints: true,
    tags: [],
    notes: "",
    nextStep: "",
    status: "Not visited",
    sent: [],
    draftSubject: "",
    draftBody: "",
    draftWhatsapp: "",
    updatedAt: "",
  };
}

export function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}
export function isTag(v: unknown): v is Tag {
  return typeof v === "string" && (TAGS as readonly string[]).includes(v);
}
const CHANNELS: readonly Channel[] = ["gmail", "mailto", "copy-email", "whatsapp", "copy-whatsapp", "pdf"];
export function isChannel(v: unknown): v is Channel {
  return typeof v === "string" && (CHANNELS as readonly string[]).includes(v);
}
