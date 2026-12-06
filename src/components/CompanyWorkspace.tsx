"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Briefcase, Eye, EyeOff, Handshake, MapPin } from "lucide-react";
import { BUCKET_LABEL, findCompany } from "@/data/companies";
import { defaultTrack, FIT_LABEL, fitOf, type Track } from "@/data/tracks";
import { getBrief } from "@/lib/brief";
import { goBack } from "@/lib/nav";
import { scoreCompany } from "@/lib/prioritizer";
import { notesOf } from "@/lib/share";
import { setPresenter, setTrackPref, useStore } from "@/lib/store";
import { emptyRecord } from "@/lib/types";
import ClientBriefTab from "@/components/ClientBriefTab";
import NotesTab from "@/components/NotesTab";
import PitchTab from "@/components/PitchTab";
import { standText } from "@/components/RouteCard";
import SendTab from "@/components/SendTab";
import { AppLink, Button, Chip, StatusPill } from "@/components/ui";

type WsTab = "pitch" | "notes" | "send";

const TAB_LABEL: Record<Track, Record<WsTab, string>> = {
  job: { pitch: "Pitch", notes: "Notes", send: "Send" },
  client: { pitch: "Brief", notes: "Notes", send: "Send" },
};

export default function CompanyWorkspace({ id }: { id: number }) {
  const { hydrated, custom, records, clientRecords, presenter, trackPref, settings, revision } = useStore();
  const [tab, setTab] = useState<WsTab>("pitch");
  const company = findCompany(id, custom);
  const track: Track = trackPref[id] ?? (company ? defaultTrack(company) : "job");
  const record = (track === "job" ? records[id] : clientRecords[id]) ?? emptyRecord();
  const notes = useMemo(() => notesOf(record), [record]);
  const jobBrief = useMemo(() => (company && track === "job" ? getBrief(company, notes) : null), [company, notes, track]);

  if (!hydrated) {
    return <p className="p-6 text-base text-slate-300">Loading…</p>;
  }
  if (!company) {
    return (
      <main className="flex flex-col gap-4 p-6">
        <h1 className="text-2xl font-bold">Company not found</h1>
        <p className="text-base text-slate-300">It may have been added on another device. Restore from the cloud in Settings.</p>
        <AppLink href="/route" variant="primary">
          Back to route
        </AppLink>
      </main>
    );
  }

  const score = scoreCompany(company);
  const fit = fitOf(company);
  const switchTrack = (t: Track) => {
    if (t !== track) setTrackPref(company.id, t);
  };

  return (
    <main className="flex flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-700 bg-slate-950/95 px-4 pb-3 pt-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <Button variant="ghost" aria-label="Back" className="-ml-2 px-3" onClick={() => goBack("/route")}>
            <ArrowLeft size={24} aria-hidden />
          </Button>
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{company.co}</h1>
          <Button
            variant={presenter ? "primary" : "secondary"}
            aria-pressed={presenter}
            aria-label={presenter ? "Presenter mode on. Tap to turn off" : "Turn on presenter mode"}
            onClick={() => setPresenter(!presenter)}
            className="px-3"
          >
            {presenter ? <Eye size={22} aria-hidden /> : <EyeOff size={22} aria-hidden />}
            <span className="text-base">{presenter ? "Presenting" : "Private"}</span>
          </Button>
        </div>

        {/* Job / Client switch */}
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-slate-700 bg-slate-900 p-1" role="radiogroup" aria-label="Goal">
          {(["job", "client"] as const).map((t) => {
            const on = t === track;
            const Icon = t === "job" ? Briefcase : Handshake;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => switchTrack(t)}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-xl text-base font-semibold transition-colors ${
                  on
                    ? t === "job"
                      ? "bg-sky-400 text-slate-950"
                      : "bg-amber-400 text-slate-950"
                    : "text-slate-300"
                }`}
              >
                <Icon size={20} aria-hidden /> {t === "job" ? "Job" : "Client"}
              </button>
            );
          })}
        </div>

        {!presenter && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Chip tone={fit === "competitor" ? "red" : fit === "both-client" ? "amber" : "violet"}>{FIT_LABEL[fit]}</Chip>
            {!company.custom && <Chip tone="emerald">Score {score.score}</Chip>}
            <Chip tone="sky">Tier {company.tier}</Chip>
            {track === "job" && <Chip>Pay: {company.pay}</Chip>}
            {track === "client" && record.dealValue.trim() && <Chip tone="amber">Deal: {record.dealValue}</Chip>}
            <StatusPill status={record.status} />
            <Chip>{BUCKET_LABEL[company.bucket]}</Chip>
          </div>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-base text-slate-300">
          <MapPin size={18} className="shrink-0 text-sky-300" aria-hidden /> {standText(company)}
        </p>
        {!presenter && track === "job" && <p className="mt-1 text-base text-slate-300">Signal: {company.hire_signal}</p>}

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-900 p-1" role="tablist" aria-label="Workspace">
          {(["pitch", "notes", "send"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`min-h-12 rounded-lg text-base font-semibold ${tab === t ? "bg-slate-50 text-slate-950" : "text-slate-300"}`}
            >
              {TAB_LABEL[track][t]}
            </button>
          ))}
        </div>
      </header>

      <div className="px-4 pt-4">
        {tab === "pitch" && track === "job" && jobBrief && (
          <PitchTab brief={jobBrief} notes={notes} presenter={presenter} company={company} me={settings.me} />
        )}
        {tab === "pitch" && track === "client" && (
          <ClientBriefTab key={`cb-${revision}`} company={company} record={record} settings={settings} presenter={presenter} />
        )}
        {tab === "notes" && <NotesTab key={`${track}-${revision}`} id={company.id} track={track} presenter={presenter} />}
        {tab === "send" && (
          <SendTab
            key={`${track}-${revision}`}
            company={company}
            record={record}
            track={track}
            settings={settings}
            presenter={presenter}
          />
        )}
      </div>
    </main>
  );
}
