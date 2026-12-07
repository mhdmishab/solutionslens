"use client";

import { useState } from "react";
import { Briefcase, ChevronDown, ChevronUp, ExternalLink, MapPin } from "lucide-react";
import { COMPANIES, DAY_SHORT } from "@/data/companies";
import {
  FIT_TEXT,
  HIRING,
  HIRING_CATEGORY_LABEL,
  HIRING_CATEGORY_NOTE,
  HIRING_CHECKED_ON,
  type HiringCategory,
  type HiringEntry,
} from "@/data/hiring";
import { useStore } from "@/lib/store";
import type { Status } from "@/lib/types";
import { AppLink, Card, Chip, LinkButton, StatusPill } from "@/components/ui";

const ORDER: HiringCategory[] = ["recent", "not-exhibiting", "older", "ruled-out"];
type Filter = "all" | HiringCategory;

const FIT_TONE = { strong: "emerald", good: "sky", stretch: "amber" } as const;

export default function JobsScreen() {
  const { records } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const groups = ORDER.filter((c) => filter === "all" || filter === c).map((c) => ({
    cat: c,
    items: HIRING.filter((h) => h.category === c).sort((a, b) => a.priority - b.priority),
  }));
  const openCount = HIRING.filter((h) => h.category !== "ruled-out").reduce((n, h) => n + h.roles.length, 0);

  return (
    <main className="flex flex-col gap-4 px-4 pt-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Jobs</h1>
        <p className="text-base text-slate-300">
          {openCount} open roles that match your profile · checked {HIRING_CHECKED_ON}
        </p>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
        {(["all", ...ORDER] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`min-h-10 shrink-0 rounded-full border px-3 text-sm ${
              filter === f ? "border-emerald-400 bg-emerald-400/15 text-emerald-200" : "border-slate-600 text-slate-300"
            }`}
          >
            {f === "all" ? "All" : HIRING_CATEGORY_LABEL[f]}
          </button>
        ))}
      </div>

      {groups.map(({ cat, items }) =>
        items.length === 0 ? null : (
          <section key={cat} className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-50">{HIRING_CATEGORY_LABEL[cat]}</h2>
              <p className="text-sm text-slate-400">{HIRING_CATEGORY_NOTE[cat]}</p>
            </div>
            {items.map((h) =>
              cat === "ruled-out" ? (
                <Card key={h.key} className="text-base text-slate-300">
                  {h.summary}
                  <p className="mt-2 text-sm text-slate-400">{h.ask}</p>
                </Card>
              ) : (
                <JobCard key={h.key} h={h} status={h.companyId !== undefined ? records[h.companyId]?.status : undefined} />
              ),
            )}
          </section>
        ),
      )}
    </main>
  );
}

function JobCard({ h, status }: { h: HiringEntry; status: Status | undefined }) {
  const [open, setOpen] = useState(h.priority <= 2);
  const company = h.companyId !== undefined ? COMPANIES.find((c) => c.id === h.companyId) : undefined;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-sm font-bold text-slate-950">
              {h.priority}
            </span>
            <h3 className="text-lg font-semibold text-slate-50">{h.employer}</h3>
          </div>
          {h.via && <p className="text-sm text-slate-400">At the show: {h.via}</p>}
        </div>
        <Chip tone={FIT_TONE[h.fit]}>{FIT_TEXT[h.fit]}</Chip>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {h.stand ? (
          <Chip tone="sky">
            <MapPin size={14} className="mr-1" aria-hidden />
            {h.stand}
            {h.day ? ` · ${DAY_SHORT[h.day]}` : ""}
          </Chip>
        ) : (
          <Chip>Not exhibiting</Chip>
        )}
        <Chip tone="violet">
          <Briefcase size={14} className="mr-1" aria-hidden />
          {h.roles.length} {h.roles.length === 1 ? "role" : "roles"}
        </Chip>
        {status && status !== "Not visited" && <StatusPill status={status} />}
      </div>

      <p className="text-base text-slate-200">{h.summary}</p>
      {h.gap && <p className="text-sm text-amber-200">Gap: {h.gap}</p>}
      <p className="text-base text-emerald-200">
        <span className="font-semibold">Ask: </span>
        {h.ask}
      </p>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-10 items-center gap-1 self-start text-base text-sky-300"
      >
        {open ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
        {open ? "Hide job details" : "Show job details"}
      </button>

      {open &&
        h.roles.map((r) => (
          <div key={r.title} className="rounded-xl border border-slate-700 bg-slate-950 p-3">
            <p className="text-base font-semibold text-slate-50">{r.title}</p>
            <p className="text-sm text-slate-400">
              {r.posted} · {r.location} · {r.experience}
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-slate-200">
              {r.requirements.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
              <span>Source: {r.source}</span>
              {r.url && (
                <LinkButton href={r.url} target="_blank" rel="noopener noreferrer" className="min-h-10 text-sm">
                  <ExternalLink size={16} aria-hidden /> Open post
                </LinkButton>
              )}
            </div>
          </div>
        ))}

      {company && (
        <AppLink href={`/company/${company.id}`} variant="primary" className="self-start">
          Open {company.co}
        </AppLink>
      )}
    </Card>
  );
}
