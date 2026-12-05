"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { ENGINEER, TRACK_RECORD } from "@/config/engineer";
import { COMPANIES, EVENT_INFO } from "@/data/companies";
import { clearAllData, setPresenter, useStore } from "@/lib/store";
import { Button, Card, SectionTitle } from "@/components/ui";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col border-b border-slate-800 py-2 last:border-0">
      <dt className="text-base text-slate-400">{label}</dt>
      <dd className={`break-all text-base ${value ? "text-slate-50" : "text-slate-500"}`}>{value || "Not set (hidden in the app)"}</dd>
    </div>
  );
}

export default function SettingsScreen() {
  const { records, custom, presenter } = useStore();
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const saved = Object.keys(records).length;

  return (
    <main className="flex flex-col gap-4 px-4 pt-4">
      <h1 className="text-2xl font-bold">Settings</h1>

      <Card>
        <SectionTitle>Engineer profile</SectionTitle>
        <p className="mb-2 text-base text-slate-300">
          Set these as NEXT_PUBLIC_* environment variables (locally in .env.local, or in Vercel) and redeploy.
        </p>
        <dl>
          <Row label="Name" value={ENGINEER.name} />
          <Row label="Title" value={ENGINEER.title} />
          <Row label="Email" value={ENGINEER.email} />
          <Row label="WhatsApp" value={ENGINEER.whatsapp ? `+${ENGINEER.whatsapp}` : ""} />
          <Row label="Portfolio" value={ENGINEER.portfolioUrl} />
          <Row label="GitHub" value={ENGINEER.githubUrl} />
          <Row label="LinkedIn" value={ENGINEER.linkedinUrl} />
          <Row label="CV" value={ENGINEER.cvUrl} />
        </dl>
      </Card>

      <Card>
        <SectionTitle>Track record used in pitches</SectionTitle>
        <ul className="flex list-disc flex-col gap-1.5 pl-6 text-base text-slate-200">
          {TRACK_RECORD.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle>Presenter mode</SectionTitle>
        <p className="mb-3 text-base text-slate-300">
          Hides score, tier, pay, hiring signal, your opener/questions and private notes so you can hand over your phone.
        </p>
        <Button variant={presenter ? "primary" : "secondary"} className="w-full" onClick={() => setPresenter(!presenter)} aria-pressed={presenter}>
          {presenter ? "Presenter mode is ON — turn off" : "Turn presenter mode on"}
        </Button>
      </Card>

      <Card>
        <SectionTitle>Data on this device</SectionTitle>
        <p className="text-base text-slate-300">
          {COMPANIES.length} companies in the plan · {saved} with notes · {custom.length} added by you. Everything is stored in this
          browser only (localStorage). Export a JSON backup from Contacts before clearing or switching phones.
        </p>
        <p className="mt-2 text-base text-slate-400">
          {EVENT_INFO.event} · {EVENT_INFO.venue}
        </p>
        {done && <p className="mt-3 rounded-xl bg-slate-800 px-4 py-3 text-base">All SolutionsLens data cleared.</p>}
        {!armed ? (
          <Button variant="secondary" className="mt-3 w-full border-red-500/60 text-red-200" onClick={() => setArmed(true)}>
            <Trash2 size={20} aria-hidden /> Clear all data…
          </Button>
        ) : (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border-2 border-red-500 p-3">
            <p className="text-base text-red-100">
              This permanently deletes all notes, contacts, statuses and added companies on this device. It cannot be undone.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setArmed(false)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={() => {
                  clearAllData();
                  setArmed(false);
                  setDone(true);
                }}
              >
                Yes, delete
              </Button>
            </div>
          </div>
        )}
      </Card>

      <p className="pb-4 text-center text-base text-slate-500">SolutionsLens · Phase 1 · works offline once loaded</p>
    </main>
  );
}
