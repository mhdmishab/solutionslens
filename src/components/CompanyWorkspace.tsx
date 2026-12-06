"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Eye, EyeOff, MapPin } from "lucide-react";
import { BUCKET_LABEL, findCompany } from "@/data/companies";
import { getBrief, type BriefNotes } from "@/lib/brief";
import { goBack } from "@/lib/nav";
import { scoreCompany } from "@/lib/prioritizer";
import { setPresenter, useStore } from "@/lib/store";
import { emptyRecord } from "@/lib/types";
import NotesTab from "@/components/NotesTab";
import PitchTab from "@/components/PitchTab";
import { standText } from "@/components/RouteCard";
import SendTab from "@/components/SendTab";
import { AppLink, Button, Chip, StatusPill } from "@/components/ui";

type WsTab = "pitch" | "notes" | "send";
const TABS: { key: WsTab; label: string }[] = [
  { key: "pitch", label: "Pitch" },
  { key: "notes", label: "Notes" },
  { key: "send", label: "Send" },
];

export default function CompanyWorkspace({ id }: { id: number }) {
  const { hydrated, custom, records, presenter } = useStore();
  const [tab, setTab] = useState<WsTab>("pitch");
  const company = findCompany(id, custom);
  const record = records[id] ?? emptyRecord();

  const notes: BriefNotes = useMemo(
    () => ({
      points: record.points,
      sharePoints: record.sharePoints,
      tags: record.tags,
      notes: record.notes,
      contacts: record.contacts,
      nextStep: record.nextStep,
    }),
    [record.points, record.sharePoints, record.tags, record.notes, record.contacts, record.nextStep],
  );
  const brief = useMemo(() => (company ? getBrief(company, notes) : null), [company, notes]);

  if (!hydrated) {
    return <p className="p-6 text-base text-slate-300">Loading…</p>;
  }
  if (!company || !brief) {
    return (
      <main className="flex flex-col gap-4 p-6">
        <h1 className="text-2xl font-bold">Company not found</h1>
        <p className="text-base text-slate-300">It may have been added on another device. Import a backup from Contacts.</p>
        <AppLink href="/route" variant="primary">
          Back to route
        </AppLink>
      </main>
    );
  }

  const score = scoreCompany(company);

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

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {!presenter && (
            <>
              {!company.custom && <Chip tone="emerald">Score {score.score}</Chip>}
              <Chip tone="sky">Tier {company.tier}</Chip>
              <Chip>Pay: {company.pay}</Chip>
              <StatusPill status={record.status} />
              <Chip>{BUCKET_LABEL[company.bucket]}</Chip>
            </>
          )}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-base text-slate-300">
          <MapPin size={18} className="shrink-0 text-sky-300" aria-hidden /> {standText(company)}
        </p>
        {!presenter && <p className="mt-1 text-base text-slate-300">Signal: {company.hire_signal}</p>}

        <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-slate-900 p-1" role="tablist" aria-label="Workspace">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`min-h-12 rounded-lg text-base font-semibold ${
                tab === t.key ? "bg-slate-50 text-slate-950" : "text-slate-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <div className="px-4 pt-4">
        {tab === "pitch" && <PitchTab brief={brief} notes={notes} presenter={presenter} />}
        {tab === "notes" && <NotesTab id={company.id} presenter={presenter} />}
        {tab === "send" && <SendTab company={company} brief={brief} record={record} presenter={presenter} />}
      </div>
    </main>
  );
}
