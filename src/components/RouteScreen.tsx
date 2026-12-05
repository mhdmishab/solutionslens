"use client";

import { Fragment, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { COMPANIES, DAY_CHIP_LABEL, DAY_KEYS, DAY_SHORT, EVENT_INFO, type Company } from "@/data/companies";
import { buildDayPlans, scoreCompany, walkingOrder, zoneOf, type Ranked } from "@/lib/prioritizer";
import { matchSkip } from "@/lib/skip";
import { setDay, useStore } from "@/lib/store";
import { plural } from "@/lib/format";
import type { CompanyRecord } from "@/lib/types";
import AddCompanyForm from "@/components/AddCompanyForm";
import RouteCard from "@/components/RouteCard";
import SkipBanner from "@/components/SkipBanner";
import { Button, inputClass } from "@/components/ui";

const PLANS = buildDayPlans(COMPANIES);

function statusOf(records: Readonly<Record<number, CompanyRecord>>, id: number) {
  return records[id]?.status ?? "Not visited";
}

export default function RouteScreen() {
  const { records, custom, day } = useStore();
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const plan = PLANS[day];
  const list = showAll ? plan.all : plan.top;
  const ordered = useMemo(() => walkingOrder(list), [list]);
  const added = custom.filter((c) => c.day === day);

  // Progress for today's top 10 + companies added today.
  const tracked: number[] = [...plan.top.map((r) => r.company.id), ...added.map((c) => c.id)];
  const uniqueTracked = Array.from(new Set(tracked));
  let met = 0;
  let visits = 0;
  let sent = 0;
  for (const id of uniqueTracked) {
    const rec = records[id];
    if (!rec) continue;
    if (rec.status !== "Not visited") met += 1;
    if (rec.status === "Office visit booked" || rec.tags.includes("Office visit agreed")) visits += 1;
    if (rec.status === "Follow-up sent" || rec.sent.length > 0) sent += 1;
  }
  const total = uniqueTracked.length;
  const pct = total === 0 ? 0 : Math.round((met / total) * 100);

  const q = query.trim().toLowerCase();
  const skip = matchSkip(query);
  const results: Company[] =
    q.length >= 2
      ? [...COMPANIES, ...custom].filter((c) => c.co.toLowerCase().includes(q) || c.focus.toLowerCase().includes(q))
      : [];

  let lastZone = "";

  return (
    <main className="flex flex-col gap-4 px-4 pt-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">SolutionsLens</h1>
        <p className="text-base text-slate-300">{EVENT_INFO.event}</p>
      </header>

      <section aria-label="Today's progress" className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
        <p className="text-base font-semibold text-slate-50">
          {day === "off_floor" ? "Off-floor" : "Today"}: {met} / {total} met · {plural(visits, "office visit", "office visits")} booked ·{" "}
          {plural(sent, "follow-up", "follow-ups")} sent
        </p>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
      </section>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Day">
        {DAY_KEYS.map((d) => (
          <button
            key={d}
            type="button"
            role="tab"
            aria-selected={d === day}
            onClick={() => {
              setDay(d);
              setShowAll(false);
            }}
            className={`min-h-12 shrink-0 rounded-full border px-4 text-base font-medium ${
              d === day ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600 bg-slate-900 text-slate-200"
            }`}
          >
            {DAY_CHIP_LABEL[d]}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <label className="relative block">
          <span className="sr-only">Search companies</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} aria-hidden />
          <input
            className={`${inputClass} pl-10 pr-12`}
            placeholder="Search all companies by name or focus"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            enterKeyHint="search"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-0 top-0 flex h-12 w-12 items-center justify-center text-slate-300"
            >
              <X size={20} aria-hidden />
            </button>
          )}
        </label>
        <SkipBanner match={skip} />
      </div>

      {q.length >= 2 ? (
        <section className="flex flex-col gap-3" aria-label="Search results">
          <p className="text-base text-slate-300">
            {plural(results.length, "match", "matches")} across all days
          </p>
          {results.map((c) => {
            const s = scoreCompany(c);
            return (
              <RouteCard
                key={c.id}
                company={c}
                rank={null}
                score={s.score}
                breakdown={s.breakdown}
                pulledFrom={null}
                dayNote={c.custom ? null : `${DAY_SHORT[c.day]} list`}
                status={statusOf(records, c.id)}
              />
            );
          })}
        </section>
      ) : (
        <>
          <p className="text-base text-slate-300">
            {day === "off_floor" ? "Top 10 LinkedIn DMs" : "Walking order: ENS → halls ascending → stands to locate"} ·{" "}
            {EVENT_INFO.route[day]}
          </p>

          {added.length > 0 && (
            <section className="flex flex-col gap-3" aria-label="Added by you">
              <h2 className="text-lg font-semibold text-violet-200">Added by you</h2>
              {added.map((c) => (
                <RouteCard key={c.id} company={c} rank={null} score={0} breakdown={[]} pulledFrom={null} status={statusOf(records, c.id)} />
              ))}
            </section>
          )}

          <section className="flex flex-col gap-3" aria-label="Route">
            {ordered.map((r: Ranked) => {
              const zone = zoneOf(r.company).label;
              const header = zone !== lastZone;
              lastZone = zone;
              return (
                <Fragment key={r.company.id}>
                  {header && <h2 className="mt-2 text-base font-semibold uppercase tracking-wide text-sky-300">{zone}</h2>}
                  <RouteCard
                    company={r.company}
                    rank={r.rank}
                    score={r.score}
                    breakdown={r.breakdown}
                    pulledFrom={r.pulledFrom ? DAY_SHORT[r.pulledFrom] : null}
                    status={statusOf(records, r.company.id)}
                  />
                </Fragment>
              );
            })}
          </section>

          {plan.all.length > plan.top.length && (
            <Button variant="secondary" onClick={() => setShowAll((v) => !v)} className="w-full">
              {showAll ? "Show only the top 10" : "Show all companies for this day (backup list)"}
            </Button>
          )}

          <AddCompanyForm day={day} />
        </>
      )}
    </main>
  );
}
