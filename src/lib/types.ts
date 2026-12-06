import type { Track } from "@/data/tracks";

export const JOB_STATUSES = [
  "Not visited",
  "Met at booth",
  "Follow-up sent",
  "CV sent",
  "Office visit booked",
  "Interview",
  "Offer",
  "Closed",
] as const;

export const CLIENT_STATUSES = [
  "Not visited",
  "Met at booth",
  "Introduced",
  "Asked to call",
  "Discovery call",
  "Proposal",
  "Won",
  "Lost",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];
export type ClientStatus = (typeof CLIENT_STATUSES)[number];
export type Status = JobStatus | ClientStatus;

export const STATUSES_BY_TRACK: Record<Track, readonly Status[]> = {
  job: JOB_STATUSES,
  client: CLIENT_STATUSES,
};

/** Statuses that end a lead (no follow-up reminders). */
export const CLOSED_STATUSES: readonly Status[] = ["Offer", "Closed", "Won", "Lost"];

/** Funnels shown on the dashboard. */
export const FUNNEL: Record<Track, readonly Status[]> = {
  job: ["Met at booth", "CV sent", "Interview", "Offer"],
  client: ["Met at booth", "Introduced", "Asked to call", "Discovery call", "Proposal", "Won"],
};

export const JOB_TAGS = [
  "Hiring now (AI/Full-Stack)",
  "Asked for CV/portfolio",
  "Office visit agreed",
  "Needs UAE PDPL/cloud help",
  "Needs M365/WhatsApp integration",
  "Follow up next week",
] as const;

export const CLIENT_TAGS = [
  "Has outsourcing backlog",
  "Needs local implementation partner",
  "Asked for team profile",
  "Wants a call",
  "Partner programme",
  "Follow up next week",
] as const;

export type JobTag = (typeof JOB_TAGS)[number];
export type ClientTag = (typeof CLIENT_TAGS)[number];
export type Tag = JobTag | ClientTag;

export const TAGS_BY_TRACK: Record<Track, readonly Tag[]> = {
  job: JOB_TAGS,
  client: CLIENT_TAGS,
};

/** Tags that make a lead "hot" on the dashboard. */
export const HOT_TAGS: readonly Tag[] = [
  "Hiring now (AI/Full-Stack)",
  "Office visit agreed",
  "Has outsourcing backlog",
  "Wants a call",
];

/** Kept for backwards compatibility with Phase 1 code. */
export const STATUSES = JOB_STATUSES;
export const TAGS = JOB_TAGS;

export type Channel = "gmail" | "mailto" | "copy-email" | "whatsapp" | "copy-whatsapp" | "pdf";

export type Contact = {
  name: string;
  role: string;
  email: string;
  /** E.164, e.g. +971501234567 */
  phone: string;
  /** Client track: this person decides on outsourcing. */
  decides: boolean;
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
  /** Next step / follow-up, datetime-local value e.g. 2026-12-15T10:00 */
  nextStep: string;
  status: Status;
  sent: SentLog[];
  /** Edited drafts; empty string = use the generated text. */
  draftSubject: string;
  draftBody: string;
  draftWhatsapp: string;
  /** Client track: rough deal size, free text (e.g. "AED 40k"). */
  dealValue: string;
  /** Client track: cached AI brief (JSON string), empty when none. */
  ai: string;
  updatedAt: string;
};

export const MAX_CONTACTS = 3;

export function emptyContact(): Contact {
  return { name: "", role: "", email: "", phone: "", decides: false };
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
    dealValue: "",
    ai: "",
    updatedAt: "",
  };
}

export function isStatus(v: unknown): v is Status {
  return (
    typeof v === "string" &&
    ((JOB_STATUSES as readonly string[]).includes(v) || (CLIENT_STATUSES as readonly string[]).includes(v))
  );
}
export function isTag(v: unknown): v is Tag {
  return typeof v === "string" && ((JOB_TAGS as readonly string[]).includes(v) || (CLIENT_TAGS as readonly string[]).includes(v));
}
const CHANNELS: readonly Channel[] = ["gmail", "mailto", "copy-email", "whatsapp", "copy-whatsapp", "pdf"];
export function isChannel(v: unknown): v is Channel {
  return typeof v === "string" && (CHANNELS as readonly string[]).includes(v);
}

/** True when the record has anything worth showing. */
export function hasActivity(r: CompanyRecord): boolean {
  return (
    r.status !== "Not visited" ||
    r.notes.trim() !== "" ||
    r.points.length > 0 ||
    r.contacts.some((c) => c.name.trim() || c.email.trim() || c.phone.trim())
  );
}

/** Local calendar date (YYYY-MM-DD) of a datetime-local value or ISO string. */
export function dayOf(value: string): string {
  return value.slice(0, 10);
}

export function todayLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Follow-up due today or overdue, and the lead is still open. */
export function isDue(r: CompanyRecord, today: string = todayLocal()): boolean {
  return r.nextStep !== "" && dayOf(r.nextStep) <= today && !CLOSED_STATUSES.includes(r.status);
}
