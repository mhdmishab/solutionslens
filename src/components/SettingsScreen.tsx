"use client";

import { useState } from "react";
import { Cloud, CloudOff, Download, RefreshCw, Save, Trash2 } from "lucide-react";
import { ENGINEER, TRACK_RECORD } from "@/config/engineer";
import { COMPANIES, EVENT_INFO } from "@/data/companies";
import { formatStamp } from "@/lib/format";
import { DEFAULT_SETTINGS, type MeProfile, type Settings, type TeamProfile } from "@/lib/settings";
import { clearAllData, saveSettings, setPresenter, useStore } from "@/lib/store";
import { flush, getPasscode, pull, setPasscode, useSyncStatus } from "@/lib/sync";
import { buildTeamPdf } from "@/lib/teamPdf";
import { Button, Card, inputClass, SectionTitle } from "@/components/ui";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col border-b border-slate-800 py-2 last:border-0">
      <dt className="text-base text-slate-400">{label}</dt>
      <dd className={`break-all text-base ${value ? "text-slate-50" : "text-slate-500"}`}>{value || "Not set (hidden in the app)"}</dd>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-base text-slate-300">
      {label}
      <input className={inputClass} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="text-sm text-slate-500">{hint}</span>}
    </label>
  );
}

function ListField({ label, value, onChange, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string }) {
  return (
    <label className="flex flex-col gap-1 text-base text-slate-300">
      {label}
      <textarea
        className={`${inputClass} min-h-32 py-2 leading-relaxed`}
        value={value.join("\n")}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
      <span className="text-sm text-slate-500">{hint ?? "One item per line."}</span>
    </label>
  );
}

const clean = (list: string[]) => list.map((x) => x.trim()).filter(Boolean);

export default function SettingsScreen() {
  const { hydrated, revision } = useStore();
  if (!hydrated) return <p className="p-6 text-base text-slate-300">Loading…</p>;
  return <SettingsBody key={revision} />;
}

function SettingsBody() {
  const { records, clientRecords, custom, presenter, settings } = useStore();
  const sync = useSyncStatus();
  const [armed, setArmed] = useState(false);
  const [done, setDone] = useState(false);
  const [pass, setPass] = useState(() => getPasscode());
  const [syncMsg, setSyncMsg] = useState("");
  const [me, setMe] = useState<MeProfile>(settings.me);
  const [team, setTeam] = useState<TeamProfile>(settings.team);
  const [savedMsg, setSavedMsg] = useState("");

  const saved = Object.keys(records).length + Object.keys(clientRecords).length;

  const save = () => {
    const next: Settings = {
      me: { ...me },
      team: {
        ...team,
        services: clean(team.services),
        delivered: clean(team.delivered),
        offerings: clean(team.offerings),
        engagement: clean(team.engagement),
      },
    };
    saveSettings(next);
    setTeam(next.team);
    setSavedMsg("Saved ✓ Messages, Q&A and the team PDF now use these details.");
  };

  const previewPdf = () => {
    const sample = COMPANIES.find((c) => c.id === 6) ?? COMPANIES[0];
    if (!sample) return;
    const doc = buildTeamPdf(sample, { ...team, services: clean(team.services), delivered: clean(team.delivered), offerings: clean(team.offerings), engagement: clean(team.engagement) }, [
      "Example key point from the booth",
    ]);
    doc.save(`${team.name.replace(/\W+/g, "_")}_profile_preview.pdf`);
  };

  const t = (patch: Partial<TeamProfile>) => setTeam((prev) => ({ ...prev, ...patch }));
  const m = (patch: Partial<MeProfile>) => setMe((prev) => ({ ...prev, ...patch }));

  return (
    <main className="flex flex-col gap-4 px-4 pt-4">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* ---------- cloud sync ---------- */}
      <Card className={sync.hasPasscode ? "border-emerald-500/50" : "border-amber-500/60"}>
        <SectionTitle>
          <span className="inline-flex items-center gap-2">
            {sync.hasPasscode ? <Cloud size={20} aria-hidden /> : <CloudOff size={20} aria-hidden />} Cloud backup (Neon)
          </span>
        </SectionTitle>
        <p className="mb-3 text-base text-slate-300">
          Everything saves on this phone first and works without signal. With the passcode set, changes also upload to your database
          whenever there&apos;s signal, and you can restore on any device.
        </p>
        <label className="flex flex-col gap-1 text-base text-slate-300">
          Sync passcode (same as APP_PASSCODE in Vercel)
          <input
            className={inputClass}
            type="password"
            autoComplete="off"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
          />
        </label>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button
            variant="primary"
            onClick={async () => {
              setSyncMsg("Connecting…");
              const r = await setPasscode(pass);
              setSyncMsg(r.message);
            }}
          >
            <Save size={20} aria-hidden /> Save & sync
          </Button>
          <Button
            disabled={!sync.hasPasscode || sync.syncing}
            onClick={async () => {
              await flush();
              setSyncMsg("Upload attempted.");
            }}
          >
            <RefreshCw size={20} aria-hidden /> Sync now
          </Button>
          <Button
            disabled={!sync.hasPasscode || sync.syncing}
            onClick={async () => {
              const r = await pull();
              setSyncMsg(r.message);
            }}
          >
            <Download size={20} aria-hidden /> Restore from cloud
          </Button>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-base">
          <div className="rounded-xl bg-slate-950 p-2">
            <dt className="text-slate-400">Waiting to upload</dt>
            <dd className="font-semibold">{sync.syncing ? "Syncing…" : sync.pending}</dd>
          </div>
          <div className="rounded-xl bg-slate-950 p-2">
            <dt className="text-slate-400">Last sync</dt>
            <dd className="font-semibold">{sync.lastSync ? formatStamp(sync.lastSync) : "Never"}</dd>
          </div>
        </dl>
        {sync.error && <p className="mt-2 rounded-xl bg-red-600/20 p-3 text-base text-red-100">{sync.error}</p>}
        {syncMsg && <p className="mt-2 text-base text-slate-200">{syncMsg}</p>}
      </Card>

      {/* ---------- my answers ---------- */}
      <Card>
        <SectionTitle>My answers (job interviews)</SectionTitle>
        <div className="flex flex-col gap-3">
          <Field label="Visa status" value={me.visaStatus} onChange={(v) => m({ visaStatus: v })} placeholder="e.g. Visit visa valid till … / own visa" />
          <Field label="Notice period" value={me.noticePeriod} onChange={(v) => m({ noticePeriod: v })} />
          <Field label="Salary range" value={me.salaryRange} onChange={(v) => m({ salaryRange: v })} placeholder="e.g. AED X–Y per month" />
          <Field label="Booking link (optional)" value={me.bookingUrl} onChange={(v) => m({ bookingUrl: v })} placeholder="https://cal.com/…" />
        </div>
      </Card>

      {/* ---------- team profile ---------- */}
      <Card>
        <SectionTitle>Team profile (client pitch & PDF)</SectionTitle>
        <p className="mb-3 text-base text-slate-300">
          Feeds the client Q&A, client messages and the one-page team PDF. Empty fields are left out of the PDF and show as yellow
          [fill in] in your private Q&A. Only list real work under Delivered.
        </p>
        <div className="flex flex-col gap-3">
          <Field label="Team / company name" value={team.name} onChange={(v) => t({ name: v })} />
          <Field label="Tagline" value={team.tagline} onChange={(v) => t({ tagline: v })} />
          <label className="flex flex-col gap-1 text-base text-slate-300">
            About (2–3 sentences)
            <textarea className={`${inputClass} min-h-28 py-2`} value={team.about} onChange={(e) => t({ about: e.target.value })} />
          </label>
          <Field label="Where you are" value={team.base} onChange={(v) => t({ base: v })} />
          <Field label="Legal entity & country" value={team.legalEntity} onChange={(v) => t({ legalEntity: v })} placeholder="e.g. Ventora Hub Pvt Ltd, India" />
          <Field label="Team size" value={team.teamSize} onChange={(v) => t({ teamSize: v })} placeholder="e.g. 6 engineers" />
          <ListField label="Services (up to 6 shown in the PDF)" value={team.services} onChange={(v) => t({ services: v })} />
          <label className="flex flex-col gap-1 text-base text-slate-300">
            Stack
            <textarea className={`${inputClass} min-h-24 py-2`} value={team.stack} onChange={(e) => t({ stack: e.target.value })} />
          </label>
          <ListField label="Delivered (real work only)" value={team.delivered} onChange={(v) => t({ delivered: v })} />
          <ListField
            label="What we can build for you (offerings)"
            value={team.offerings}
            onChange={(v) => t({ offerings: v })}
            hint="Solutions you offer. Shown as offerings, not as past client projects."
          />
          <ListField label="How we work (engagement models)" value={team.engagement} onChange={(v) => t({ engagement: v })} />
          <Field label="Rate range" value={team.rateRange} onChange={(v) => t({ rateRange: v })} placeholder="e.g. USD 25–35 per hour" hint="Shown only in your private Q&A, never in the PDF." />
          <Field label="GITEX discount offer" value={team.discountOffer} onChange={(v) => t({ discountOffer: v })} placeholder="e.g. 15% off the first project" />
          <Field label="Website" value={team.website} onChange={(v) => t({ website: v })} placeholder="ventorahub.com" />
          <Field label="Team email" value={team.email} onChange={(v) => t({ email: v })} placeholder={ENGINEER.email} />
          <Field label="Team phone / WhatsApp" value={team.phone} onChange={(v) => t({ phone: v })} placeholder="+971…" />
          <Field label="Booking link" value={team.bookingUrl} onChange={(v) => t({ bookingUrl: v })} placeholder="https://cal.com/…" />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Button variant="primary" onClick={save}>
            <Save size={20} aria-hidden /> Save profile
          </Button>
          <Button onClick={previewPdf}>
            <Download size={20} aria-hidden /> Preview team PDF
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setTeam(DEFAULT_SETTINGS.team);
              setSavedMsg("Defaults loaded. Tap Save profile to keep them.");
            }}
          >
            Reset to defaults
          </Button>
        </div>
        {savedMsg && <p className="mt-2 text-base text-emerald-300">{savedMsg}</p>}
      </Card>

      {/* ---------- engineer ---------- */}
      <Card>
        <SectionTitle>Engineer profile (from Vercel env)</SectionTitle>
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
        <h3 className="mt-3 text-base font-semibold text-slate-200">Track record used in job pitches</h3>
        <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-6 text-base text-slate-200">
          {TRACK_RECORD.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle>Presenter mode</SectionTitle>
        <p className="mb-3 text-base text-slate-300">
          Hides score, tier, pay, signals, tips, Q&A and private notes so you can hand over your phone.
        </p>
        <Button variant={presenter ? "primary" : "secondary"} className="w-full" onClick={() => setPresenter(!presenter)} aria-pressed={presenter}>
          {presenter ? "Presenter mode is ON — turn off" : "Turn presenter mode on"}
        </Button>
      </Card>

      <Card>
        <SectionTitle>Data on this device</SectionTitle>
        <p className="text-base text-slate-300">
          {COMPANIES.length} companies in the plan · {saved} records with notes · {custom.length} added by you.
        </p>
        <p className="mt-2 text-base text-slate-400">
          {EVENT_INFO.event} · {EVENT_INFO.venue}
        </p>
        {done && <p className="mt-3 rounded-xl bg-slate-800 px-4 py-3 text-base">This device was cleared. Your cloud copy is untouched.</p>}
        {!armed ? (
          <Button variant="secondary" className="mt-3 w-full border-red-500/60 text-red-200" onClick={() => setArmed(true)}>
            <Trash2 size={20} aria-hidden /> Clear this device…
          </Button>
        ) : (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border-2 border-red-500 p-3">
            <p className="text-base text-red-100">
              Deletes all notes, contacts and settings on this phone. The cloud copy stays (restore it with Restore from cloud). Without
              cloud sync, this cannot be undone.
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
                Yes, clear
              </Button>
            </div>
          </div>
        )}
      </Card>

      <p className="pb-4 text-center text-base text-slate-500">SolutionsLens · works offline, syncs when online</p>
    </main>
  );
}
