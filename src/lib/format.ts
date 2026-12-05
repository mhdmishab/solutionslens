import type { DayKey } from "@/data/companies";

/** Strip spaces/dashes; 05XXXXXXXX -> +9715XXXXXXXX; 00... -> +...; returns E.164 when possible. */
export function normalizePhone(input: string): string {
  let s = input.replace(/[\s\-().]/g, "");
  if (s === "") return "";
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  else if (/^05\d{8}$/.test(s)) s = `+971${s.slice(1)}`;
  else if (/^971\d{8,9}$/.test(s)) s = `+${s}`;
  return s;
}

export function isE164(s: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(s);
}

export function isValidEmail(s: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
}

export function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

export function firstName(full: string): string {
  return full.trim().split(/\s+/)[0] ?? "";
}

/** "2026-12-15T10:00" -> "Tue 15 Dec, 10:00" */
export function formatNextStep(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function formatStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

const DUBAI_DAYS: Record<string, DayKey> = {
  "2026-12-08": "tue_dec_8_am",
  "2026-12-09": "wed_dec_9_am",
  "2026-12-10": "thu_dec_10",
  "2026-12-11": "fri_dec_11",
};

/** Today's chip in Asia/Dubai (Dec 8-11), otherwise Tue. */
export function defaultDay(now: Date = new Date()): DayKey {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Dubai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    return DUBAI_DAYS[parts] ?? "tue_dec_8_am";
  } catch {
    return "tue_dec_8_am";
  }
}

export function safeFileName(s: string): string {
  return s.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "Company";
}

export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
