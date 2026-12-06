"use client";

import type { Company } from "@/data/companies";
import { fitOf } from "@/data/tracks";
import { parseClientAi, readClientAi } from "@/lib/clientBrief";
import type { Settings } from "@/lib/settings";
import { updateRecord } from "@/lib/store";
import { getPasscode } from "@/lib/sync";
import type { CompanyRecord } from "@/lib/types";

type Payload = {
  company: { co: string; focus: string; hq: string; tier: string; bucket: string; hire_signal: string; web: string | null };
  fit: string;
  points: string[];
  notes: string;
  team: { name: string; services: string[]; delivered: string[] };
};

/** Only the fields the prompt uses, already trimmed (fewer tokens, smaller request). */
function payloadFor(company: Company, record: CompanyRecord, settings: Settings): Payload {
  return {
    company: {
      co: company.co,
      focus: company.focus,
      hq: company.hq,
      tier: company.tier,
      bucket: company.bucket,
      hire_signal: company.hire_signal,
      web: company.web,
    },
    fit: fitOf(company),
    points: record.points.map((p) => p.trim()).filter(Boolean).slice(0, 8),
    notes: record.notes.trim().slice(0, 600),
    team: {
      name: settings.team.name,
      services: settings.team.services.slice(0, 6),
      delivered: settings.team.delivered.slice(0, 5),
    },
  };
}

/** Small, stable fingerprint of the inputs (djb2). */
function fingerprint(p: Payload): string {
  const s = JSON.stringify(p);
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `c${(h >>> 0).toString(36)}`;
}

/** True when the cached AI brief already matches the current notes (no call needed). */
export function aiUpToDate(company: Company, record: CompanyRecord, settings: Settings): boolean {
  const ai = readClientAi(record.ai);
  return ai !== null && ai.sig === fingerprint(payloadFor(company, record, settings));
}

const inFlight = new Set<number>();

/** Asks /api/analyze (Gemini) for a client brief and caches it on the client record. */
export async function generateClientAi(
  company: Company,
  record: CompanyRecord,
  settings: Settings,
): Promise<{ ok: boolean; message: string }> {
  const payload = payloadFor(company, record, settings);
  const sig = fingerprint(payload);
  const existing = readClientAi(record.ai);
  if (existing && existing.sig === sig) return { ok: true, message: "Already up to date. No AI call needed." };
  if (inFlight.has(company.id)) return { ok: false, message: "Already working on it…" };

  const pass = getPasscode();
  if (!pass) return { ok: false, message: "Set the sync passcode in Settings first (it also protects the AI route)." };
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, message: "No signal. The template brief is shown." };

  inFlight.add(company.id);
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-slens-passcode": pass },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { ai?: unknown; error?: string; cached?: boolean };
    if (!res.ok) {
      if (res.status === 401) return { ok: false, message: "Wrong passcode." };
      if (res.status === 503) return { ok: false, message: "GEMINI_API_KEY isn't set on the server yet." };
      return { ok: false, message: data.error ?? `AI request failed (${res.status}).` };
    }
    const ai = parseClientAi(data.ai);
    if (!ai) return { ok: false, message: "AI returned an unexpected format. Try again." };
    updateRecord(company.id, { ai: JSON.stringify({ ...ai, sig }) }, "client");
    return { ok: true, message: data.cached ? "AI brief ready (from cache, no tokens used)." : "AI brief ready. Saved, so it works offline now." };
  } catch {
    return { ok: false, message: "Couldn't reach the server. The template brief is shown." };
  } finally {
    inFlight.delete(company.id);
  }
}
