"use client";

import { useState } from "react";
import { ArrowRight, MapPin } from "lucide-react";
import { BUCKET_LABEL, DAY_SHORT, type Company } from "@/data/companies";
import { FIT_LABEL, fitOf } from "@/data/tracks";
import type { ScoreLine } from "@/lib/prioritizer";
import type { Status } from "@/lib/types";
import { AppLink, Card, Chip, StatusPill } from "@/components/ui";
import { HIRING_BY_COMPANY } from "@/data/hiring";

type Props = {
  company: Company;
  rank: number | null;
  score: number;
  breakdown: ScoreLine[];
  pulledFrom: string | null;
  /** Shown in search results: which day's list the company belongs to. */
  dayNote?: string | null;
  status: Status;
  /** Client-track stage, shown when the client track has activity. */
  clientStatus?: Status | null;
};

export function standText(c: Company): string {
  if (c.stand) return c.stand;
  if (c.hall === "ENS") return "Expand North Star — check app for stand";
  if (!c.exhibiting) return "Not exhibiting — LinkedIn / email";
  return "Stand unknown — check GITEX app";
}

export default function RouteCard({ company: c, rank, score, breakdown, pulledFrom, dayNote = null, status, clientStatus = null }: Props) {
  const [why, setWhy] = useState(false);
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        {rank !== null ? (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-lg font-bold text-slate-50">
            #{rank}
          </div>
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-sm font-bold text-violet-200">
            NEW
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-semibold leading-tight text-slate-50">{c.co}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Chip tone={fitOf(c) === "competitor" ? "red" : fitOf(c) === "both-client" ? "amber" : fitOf(c) === "job" ? "sky" : "violet"}>
              {FIT_LABEL[fitOf(c)]}
            </Chip>
            {HIRING_BY_COMPANY.has(c.id) && <Chip tone="emerald">💼 Hiring #{HIRING_BY_COMPANY.get(c.id)?.priority}</Chip>}
            <Chip>Tier {c.tier}</Chip>
            <Chip>
              {c.bucket} · {BUCKET_LABEL[c.bucket]}
            </Chip>
            {pulledFrom && <Chip tone="amber">Pulled forward from {pulledFrom}</Chip>}
            {dayNote && <Chip>{dayNote}</Chip>}
            {c.custom && <Chip tone="violet">Added by you · {DAY_SHORT[c.day]}</Chip>}
          </div>
        </div>
        {!c.custom && (
          <button
            type="button"
            onClick={() => setWhy((v) => !v)}
            aria-expanded={why}
            aria-label={`Score ${score}. Show why`}
            className="flex min-h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-emerald-500/60 bg-emerald-500/15 px-2 text-emerald-200"
          >
            <span className="text-xl font-bold leading-none">{score}</span>
            <span className="text-xs">why?</span>
          </button>
        )}
      </div>

      {why && (
        <ul className="rounded-xl bg-slate-950 p-3 text-base">
          {breakdown.map((b) => (
            <li key={b.label} className="flex justify-between gap-2 py-0.5">
              <span className="text-slate-300">{b.label}</span>
              <span className={b.points > 0 ? "font-semibold text-emerald-300" : "text-slate-500"}>{b.points > 0 ? "+" : ""}{b.points}</span>
            </li>
          ))}
          <li className="mt-1 flex justify-between border-t border-slate-700 pt-1 font-semibold">
            <span>Total</span>
            <span>{score}</span>
          </li>
        </ul>
      )}

      <p className="flex items-center gap-2 text-base text-slate-200">
        <MapPin size={18} className="shrink-0 text-sky-300" aria-hidden />
        {standText(c)}
      </p>
      <p className="text-base text-slate-300">
        <span className="text-slate-400">Signal: </span>
        {c.hire_signal}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base text-sky-300">Job:</span>
        <StatusPill status={status} />
        {clientStatus && clientStatus !== "Not visited" && (
          <>
            <span className="text-base text-amber-300">Client:</span>
            <StatusPill status={clientStatus} />
          </>
        )}
      </div>
      <AppLink href={`/company/${c.id}`} variant="primary" className="w-full text-lg">
        Open booth workspace <ArrowRight size={20} aria-hidden />
      </AppLink>
    </Card>
  );
}
