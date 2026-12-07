import type { Company } from "@/data/companies";

export type Track = "job" | "client";

/**
 * How a company fits your two goals.
 * - job: pitch yourself only
 * - both-job: lead with the job; mention the team only if they aren't hiring
 * - both-client: lead with understanding their product and introducing the team
 * - partner: job first; their partner programme can refer implementation work
 * - competitor: sells the same service as your team; never mention the team
 */
export type Fit = "job" | "both-job" | "both-client" | "partner" | "competitor";

// Updated 7 Dec 2026 after checking the official GITEX 2026 exhibitor directory.
const BOTH_JOB = [1, 2, 3, 4, 7, 8, 9, 12, 16, 22, 26, 27, 32, 34, 39, 95, 96, 98, 99, 101, 102, 103, 104, 109, 110];
const BOTH_CLIENT = [5, 6, 10, 11, 13, 14, 15, 18, 19, 20, 23, 24, 25, 97, 105, 108, 111, 112];
const PARTNER = [38, 53, 57, 66, 67, 69, 72, 83];
const COMPETITOR = [33, 43, 44, 114];

const FIT_BY_ID = new Map<number, Fit>([
  ...BOTH_JOB.map((id): [number, Fit] => [id, "both-job"]),
  ...BOTH_CLIENT.map((id): [number, Fit] => [id, "both-client"]),
  ...PARTNER.map((id): [number, Fit] => [id, "partner"]),
  ...COMPETITOR.map((id): [number, Fit] => [id, "competitor"]),
]);

export function fitOf(c: Company): Fit {
  if (c.custom) return "both-job";
  return FIT_BY_ID.get(c.id) ?? "job";
}

export function defaultTrack(c: Company): Track {
  return fitOf(c) === "both-client" ? "client" : "job";
}

export const FIT_LABEL: Record<Fit, string> = {
  job: "Job",
  "both-job": "Job + Client",
  "both-client": "Client + Job",
  partner: "Job + Partner prog.",
  competitor: "Job · competitor",
};

export const FIT_WHY: Record<Fit, string> = {
  job: "Buys through procurement and vendor registration. Pitch yourself for a role.",
  "both-job": "Lead with the job. If they aren't hiring, mention the team takes overflow work.",
  "both-client": "Lead with their product and introduce Ventora Hub. Ask about hiring only if it comes up.",
  partner: "Job first. Their partner managers refer implementation work: ask how partners get referrals.",
  competitor: "Sells the same service as Ventora Hub. Pitch yourself only and never mention the team.",
};

export type FitFilter = "all" | "job" | "client" | "both" | "due";

export const FIT_FILTER_LABEL: Record<FitFilter, string> = {
  all: "All",
  job: "Job only",
  client: "Client first",
  both: "Both",
  due: "Due today",
};

export function matchesFilter(c: Company, f: FitFilter): boolean {
  const fit = fitOf(c);
  if (f === "job") return fit === "job" || fit === "competitor";
  if (f === "client") return fit === "both-client";
  if (f === "both") return fit === "both-job" || fit === "partner";
  return true;
}

export const TRACK_LABEL: Record<Track, string> = { job: "Job", client: "Client" };
