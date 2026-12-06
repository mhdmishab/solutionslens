"use client";

import { BarChart3, Bell, Flame } from "lucide-react";
import { COMPANIES, DAY_KEYS, DAY_SHORT, type Company, type DayKey } from "@/data/companies";
import { TRACK_LABEL, type Track } from "@/data/tracks";
import { navigate } from "@/lib/nav";
import type { DayPlan } from "@/lib/prioritizer";
import { setTrackPref } from "@/lib/store";
import {
  CLIENT_STATUSES,
  CLOSED_STATUSES,
  FUNNEL,
  HOT_TAGS,
  isDue,
  JOB_STATUSES,
  type CompanyRecord,
  type Status,
} from "@/lib/types";
import { Card, Chip } from "@/components/ui";
import { formatNextStep, plural } from "@/lib/format";

type Records = Readonly<Record<number, CompanyRecord>>;

type Props = {
  day: DayKey;
  plans: Record<DayKey, DayPlan>;
  records: Records;
  clientRecords: Records;
  custom: readonly Company[];
};

const ORDER: Record<Track, readonly Status[]> = { job: JOB_STATUSES, client: CLIENT_STATUSES };

/** How far a lead got. Closed / Lost count as "met" only. */
function reached(track: Track, status: Status, stage: Status): boolean {
  const order = ORDER[track];
  const s = status === "Closed" || status === "Lost" ? "Met at booth" : status;
  return order.indexOf(s) >= order.indexOf(stage) && order.indexOf(s) > 0;
}

function met(r: CompanyRecord | undefined): boolean {
  return Boolean(r && r.status !== "Not visited");
}

function open(id: number, track: Track) {
  setTrackPref(id, track);
  navigate(`/company/${id}`);
}

function Funnel({ track, records }: { track: Track; records: Records }) {
  const all = Object.values(records);
  const rows = FUNNEL[track].map((stage) => ({ stage, n: all.filter((r) => reached(track, r.status, stage)).length }));
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div>
      <h3 className={`mb-2 text-base font-semibold ${track === "job" ? "text-sky-300" : "text-amber-300"}`}>{TRACK_LABEL[track]} funnel</h3>
      <ul className="flex flex-col gap-1.5">
        {rows.map((r) => (
          <li key={r.stage} className="flex items-center gap-2 text-base">
            <span className="w-32 shrink-0 text-slate-300">{r.stage}</span>
            <span className="h-6 flex-1 overflow-hidden rounded-md bg-slate-800">
              <span
                className={`block h-full rounded-md ${track === "job" ? "bg-sky-400" : "bg-amber-400"}`}
                style={{ width: `${(r.n / max) * 100}%` }}
              />
            </span>
            <span className="w-8 text-right font-semibold">{r.n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Dashboard({ day, plans, records, clientRecords, custom }: Props) {
  const all = [...COMPANIES, ...custom];
  const byId = new Map(all.map((c) => [c.id, c]));

  // ---------- today strip (selected day) ----------
  const ids = Array.from(new Set([...plans[day].top.map((r) => r.company.id), ...custom.filter((c) => c.day === day).map((c) => c.id)]));
  const metToday = ids.filter((id) => met(records[id]) || met(clientRecords[id])).length;
  const jobSent = ids.filter((id) => (records[id]?.sent.length ?? 0) > 0).length;
  const introduced = ids.filter((id) => (clientRecords[id]?.sent.length ?? 0) > 0).length;
  const contacts = ids.reduce(
    (n, id) =>
      n +
      [...(records[id]?.contacts ?? []), ...(clientRecords[id]?.contacts ?? [])].filter((c) => c.name.trim() || c.email.trim() || c.phone.trim())
        .length,
    0,
  );
  const pct = ids.length === 0 ? 0 : Math.round((metToday / ids.length) * 100);

  // ---------- due + hot ----------
  type Lead = { company: Company; track: Track; record: CompanyRecord };
  const leads: Lead[] = [];
  for (const [track, src] of [["job", records], ["client", clientRecords]] as const) {
    for (const [idStr, record] of Object.entries(src)) {
      const company = byId.get(Number(idStr));
      if (company) leads.push({ company, track, record });
    }
  }
  const due = leads.filter((l) => isDue(l.record)).sort((a, b) => (a.record.nextStep < b.record.nextStep ? -1 : 1));
  const hot = leads.filter(
    (l) => !CLOSED_STATUSES.includes(l.record.status) && l.record.tags.some((t) => HOT_TAGS.includes(t)),
  );

  return (
    <section className="flex flex-col gap-3" aria-label="Dashboard">
      <Card>
        <p className="text-base font-semibold text-slate-50">
          {day === "off_floor" ? "Off-floor" : "Today"}: {metToday} / {ids.length} met
        </p>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-950 p-2">
            <dt className="text-sm text-slate-400">Contacts</dt>
            <dd className="text-2xl font-bold">{contacts}</dd>
          </div>
          <div className="rounded-xl bg-slate-950 p-2">
            <dt className="text-sm text-sky-300">Job follow-ups</dt>
            <dd className="text-2xl font-bold">{jobSent}</dd>
          </div>
          <div className="rounded-xl bg-slate-950 p-2">
            <dt className="text-sm text-amber-300">Client intros</dt>
            <dd className="text-2xl font-bold">{introduced}</dd>
          </div>
        </dl>
      </Card>

      {due.length > 0 && (
        <Card className="border-amber-400">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-amber-200">
            <Bell size={20} aria-hidden /> Follow-ups due ({due.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {due.slice(0, 6).map((l) => (
              <li key={`${l.track}-${l.company.id}`}>
                <button
                  type="button"
                  onClick={() => open(l.company.id, l.track)}
                  className="flex min-h-12 w-full items-center justify-between gap-2 rounded-xl bg-slate-950 px-3 text-left text-base"
                >
                  <span className="min-w-0 truncate">
                    <Chip tone={l.track === "job" ? "sky" : "amber"} className="mr-2">
                      {TRACK_LABEL[l.track]}
                    </Chip>
                    {l.company.co}
                  </span>
                  <span className="shrink-0 text-amber-200">{formatNextStep(l.record.nextStep)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {hot.length > 0 && (
        <Card>
          <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-rose-200">
            <Flame size={20} aria-hidden /> Hot leads ({hot.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {hot.slice(0, 10).map((l) => (
              <button
                key={`${l.track}-${l.company.id}`}
                type="button"
                onClick={() => open(l.company.id, l.track)}
                className={`min-h-12 rounded-full border px-4 text-base ${
                  l.track === "job" ? "border-sky-500 text-sky-100" : "border-amber-500 text-amber-100"
                }`}
              >
                {l.company.co} · {l.record.status}
              </button>
            ))}
          </div>
        </Card>
      )}

      <details className="rounded-2xl border border-slate-700 bg-slate-900 p-4">
        <summary className="flex min-h-8 cursor-pointer items-center gap-2 text-lg font-semibold">
          <BarChart3 size={20} aria-hidden /> Analytics
        </summary>
        <div className="mt-3 flex flex-col gap-5">
          <Funnel track="job" records={records} />
          <Funnel track="client" records={clientRecords} />
          <div>
            <h3 className="mb-2 text-base font-semibold text-slate-200">Coverage by day (top 10 met)</h3>
            <ul className="flex flex-col gap-1.5">
              {DAY_KEYS.map((d) => {
                const top = plans[d].top.map((r) => r.company.id);
                const n = top.filter((id) => met(records[id]) || met(clientRecords[id])).length;
                return (
                  <li key={d} className="flex items-center gap-2 text-base">
                    <span className="w-24 shrink-0 text-slate-300">{DAY_SHORT[d]}</span>
                    <span className="h-6 flex-1 overflow-hidden rounded-md bg-slate-800">
                      <span className="block h-full rounded-md bg-emerald-400" style={{ width: `${(n / Math.max(1, top.length)) * 100}%` }} />
                    </span>
                    <span className="w-12 text-right font-semibold">
                      {n}/{top.length}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-base text-slate-400">
            {plural(leads.filter((l) => l.record.status !== "Not visited").length, "lead", "leads")} across both tracks.
          </p>
        </div>
      </details>
    </section>
  );
}
