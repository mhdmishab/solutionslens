"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Briefcase, Download, FileJson, FileText, Handshake, Mail, MessageCircle, Star, Upload } from "lucide-react";
import { COMPANIES, type Company } from "@/data/companies";
import { FIT_LABEL, fitOf, TRACK_LABEL, type Track } from "@/data/tracks";
import { formatNextStep, formatStamp } from "@/lib/format";
import { gmailUrl, logSent, makePdfFile, outgoingFor, SEND_RESULT_MESSAGE, sendWithPdf, waUrl } from "@/lib/share";
import { navigate } from "@/lib/nav";
import { exportBackup, importBackup, setTrackPref, useStore } from "@/lib/store";
import { downloadText, toCsv } from "@/lib/download";
import { hasActivity, isDue, STATUSES_BY_TRACK, type CompanyRecord, type Contact, type Status } from "@/lib/types";
import { Button, Card, Chip, StatusPill } from "@/components/ui";

type Row = { company: Company; record: CompanyRecord; contact: Contact | null };
type Filter = Status | "All" | "Due";

export default function ContactsScreen() {
  const { records, clientRecords, custom, hydrated, settings } = useStore();
  const [track, setTrack] = useState<Track>("job");
  const [filter, setFilter] = useState<Filter>("All");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const source = track === "job" ? records : clientRecords;
  const rows: Row[] = [];
  for (const company of [...COMPANIES, ...custom]) {
    const record = source[company.id];
    if (!record || !hasActivity(record)) continue;
    const people = record.contacts.filter((c) => c.name.trim() || c.email.trim() || c.phone.trim());
    if (people.length === 0) rows.push({ company, record, contact: null });
    else for (const contact of people) rows.push({ company, record, contact });
  }
  rows.sort((a, b) => {
    const da = isDue(a.record) ? 0 : 1;
    const db = isDue(b.record) ? 0 : 1;
    if (da !== db) return da - db;
    return b.record.updatedAt > a.record.updatedAt ? 1 : -1;
  });
  const shown =
    filter === "All" ? rows : filter === "Due" ? rows.filter((r) => isDue(r.record)) : rows.filter((r) => r.record.status === filter);
  const counts = new Map<Status, number>();
  rows.forEach((r) => counts.set(r.record.status, (counts.get(r.record.status) ?? 0) + 1));
  const dueCount = new Set(rows.filter((r) => isDue(r.record)).map((r) => r.company.id)).size;

  const switchTrack = (t: Track) => {
    setTrack(t);
    setFilter("All");
    setMsg("");
  };

  const send = async (row: Row, channel: "whatsapp" | "gmail") => {
    setBusy(true);
    try {
      const out = outgoingFor(row.company, row.record, row.contact, track, settings);
      const file = makePdfFile(row.company, out, row.record, settings);
      const result =
        channel === "whatsapp"
          ? await sendWithPdf({ file, title: file.name, text: out.whatsapp, fallbackUrl: waUrl(out.waDigits, out.whatsapp) })
          : await sendWithPdf({ file, title: out.subject, text: out.body, fallbackUrl: gmailUrl(out.to, out.subject, out.body), clipboard: out.to });
      if (result === "shared") logSent(row.company.id, channel, track);
      const who = row.contact?.name || row.company.co;
      setMsg(result === "shared" ? `Sent to ${who} via ${channel === "whatsapp" ? "WhatsApp" : "email"} ✓ and logged.` : SEND_RESULT_MESSAGE[result]);
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = () => {
    const header = [
      "Company",
      "Fit",
      "Name",
      "Role",
      "Email",
      "WhatsApp/Mobile",
      ...(track === "client" ? ["Decides outsourcing", "Deal value"] : []),
      "Stage",
      "Tags",
      "Key points",
      "Next step",
      "Notes",
      "Last sent",
      "Updated",
    ];
    const data = shown.map((r) => {
      const last = r.record.sent[r.record.sent.length - 1];
      return [
        r.company.co,
        FIT_LABEL[fitOf(r.company)],
        r.contact?.name ?? "",
        r.contact?.role ?? "",
        r.contact?.email ?? "",
        r.contact?.phone ?? "",
        ...(track === "client" ? [r.contact?.decides ? "Yes" : "", r.record.dealValue] : []),
        r.record.status,
        r.record.tags.join(" | "),
        r.record.points.join(" | "),
        formatNextStep(r.record.nextStep),
        r.record.notes,
        last ? `${last.channel} ${formatStamp(last.at)}` : "",
        r.record.updatedAt ? formatStamp(r.record.updatedAt) : "",
      ];
    });
    const name = track === "client" ? "client_leads" : "job_contacts";
    downloadText(`SolutionsLens_${name}_${new Date().toISOString().slice(0, 10)}.csv`, toCsv([header, ...data]), "text/csv;charset=utf-8");
  };

  const exportJson = () => {
    downloadText(
      `SolutionsLens_backup_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`,
      JSON.stringify(exportBackup(), null, 2),
      "application/json",
    );
    setMsg("Backup downloaded. Keep it somewhere safe.");
  };

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!window.confirm("Import this backup? Matching records on this device will be overwritten.")) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      setMsg(importBackup(parsed).message);
    } catch {
      setMsg("That file isn't valid JSON.");
    }
  };

  const filters: Filter[] = ["All", "Due", ...STATUSES_BY_TRACK[track].filter((s) => s !== "Not visited")];

  return (
    <main className="flex flex-col gap-4 px-4 pt-4">
      <h1 className="text-2xl font-bold">Contacts</h1>

      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-700 bg-slate-900 p-1" role="radiogroup" aria-label="Goal">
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
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl text-base font-semibold ${
                on ? (t === "job" ? "bg-sky-400 text-slate-950" : "bg-amber-400 text-slate-950") : "text-slate-300"
              }`}
            >
              <Icon size={20} aria-hidden /> {TRACK_LABEL[t]}
            </button>
          );
        })}
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Filter by stage">
        {filters.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            className={`min-h-12 shrink-0 rounded-full border px-4 text-base ${
              filter === s
                ? "border-emerald-400 bg-emerald-400 font-semibold text-slate-950"
                : s === "Due" && dueCount > 0
                  ? "border-amber-400 text-amber-200"
                  : "border-slate-600 text-slate-200"
            }`}
          >
            {s === "Due" ? "Due today" : s} ({s === "All" ? rows.length : s === "Due" ? dueCount : (counts.get(s) ?? 0)})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button variant="primary" onClick={exportCsv} disabled={shown.length === 0}>
          <Download size={20} aria-hidden /> Export {track === "client" ? "client leads" : "job contacts"} CSV
        </Button>
        <Button onClick={exportJson}>
          <FileJson size={20} aria-hidden /> Export JSON backup
        </Button>
        <Button onClick={() => fileRef.current?.click()}>
          <Upload size={20} aria-hidden /> Import JSON backup
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onImport(e)} />
      </div>
      {msg && (
        <p role="status" className="sticky top-2 z-20 rounded-xl bg-emerald-400 px-4 py-3 text-base font-semibold text-slate-950">
          {msg}
        </p>
      )}

      {!hydrated ? (
        <p className="text-base text-slate-300">Loading…</p>
      ) : shown.length === 0 ? (
        <Card>
          <p className="text-base text-slate-300">
            No {track === "client" ? "client leads" : "job contacts"} here yet. Open a booth workspace, switch to {TRACK_LABEL[track]}, and
            add people in Notes.
          </p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((r, i) => {
            const out = outgoingFor(r.company, r.record, r.contact, track, settings);
            const due = isDue(r.record);
            return (
              <li key={`${r.company.id}-${i}`}>
                <Card className={`flex flex-col gap-2 ${due ? "border-amber-400" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-lg font-semibold text-slate-50">
                        {r.contact?.name || "No contact captured"}
                        {track === "client" && r.contact?.decides && (
                          <Star size={18} className="text-amber-300" aria-label="Decides on outsourcing" />
                        )}
                      </p>
                      <p className="text-base text-slate-300">
                        {r.contact?.role ? `${r.contact.role} · ` : ""}
                        {r.company.co}
                      </p>
                    </div>
                    <StatusPill status={r.record.status} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Chip tone="violet">{FIT_LABEL[fitOf(r.company)]}</Chip>
                    {due && <Chip tone="amber">Follow-up due</Chip>}
                    {track === "client" && r.record.dealValue.trim() && <Chip tone="amber">{r.record.dealValue}</Chip>}
                  </div>
                  {r.contact?.email && <p className="break-all text-base text-slate-200">{r.contact.email}</p>}
                  {r.contact?.phone && <p className="text-base text-slate-200">{r.contact.phone}</p>}
                  {r.record.nextStep && (
                    <p className={`text-base ${due ? "font-semibold text-amber-200" : "text-sky-200"}`}>Next: {formatNextStep(r.record.nextStep)}</p>
                  )}
                  {r.record.sent.length > 0 && (
                    <p className="text-base text-emerald-300">Last sent: {formatStamp(r.record.sent[r.record.sent.length - 1]?.at ?? "")}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="whatsapp" disabled={busy} onClick={() => void send(r, "whatsapp")}>
                      <MessageCircle size={20} aria-hidden /> WhatsApp + PDF
                    </Button>
                    <Button variant="primary" disabled={busy} onClick={() => void send(r, "gmail")}>
                      <Mail size={20} aria-hidden /> Email + PDF
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={() => {
                        setTrackPref(r.company.id, track);
                        navigate(`/company/${r.company.id}`);
                      }}
                    >
                      <FileText size={18} aria-hidden /> Open workspace
                    </Button>
                    {out.waDigits ? (
                      <a
                        className="inline-flex min-h-12 items-center justify-center gap-1 rounded-xl border border-green-600 bg-green-600/20 text-base text-green-100"
                        href={waUrl(out.waDigits, out.whatsapp)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle size={18} aria-hidden /> Their chat (text)
                      </a>
                    ) : (
                      <span className="flex items-center justify-center text-base text-slate-500">No WhatsApp no.</span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
