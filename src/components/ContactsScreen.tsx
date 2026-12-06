"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, FileJson, FileText, Mail, MessageCircle, Upload } from "lucide-react";
import { COMPANIES, type Company } from "@/data/companies";
import { formatNextStep, formatStamp } from "@/lib/format";
import { gmailUrl, logSent, makePdfFile, outgoingFor, SEND_RESULT_MESSAGE, sendWithPdf, waUrl } from "@/lib/share";
import { exportBackup, importBackup, useStore } from "@/lib/store";
import { downloadText, toCsv } from "@/lib/download";
import { STATUSES, type CompanyRecord, type Contact, type Status } from "@/lib/types";
import { AppLink, Button, Card, StatusPill } from "@/components/ui";

type Row = { company: Company; record: CompanyRecord; contact: Contact | null };

export default function ContactsScreen() {
  const { records, custom, hydrated } = useStore();
  const [filter, setFilter] = useState<Status | "All">("All");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (row: Row, channel: "whatsapp" | "gmail") => {
    setBusy(true);
    try {
      const out = outgoingFor(row.company, row.record, row.contact);
      const file = makePdfFile(row.company, out.brief, row.record);
      const result =
        channel === "whatsapp"
          ? await sendWithPdf({ file, title: file.name, text: out.whatsapp, fallbackUrl: waUrl(out.waDigits, out.whatsapp) })
          : await sendWithPdf({
              file,
              title: out.subject,
              text: out.body,
              fallbackUrl: gmailUrl(out.to, out.subject, out.body),
              clipboard: out.to,
            });
      if (result === "shared") logSent(row.company.id, channel);
      const who = row.contact?.name || row.company.co;
      setMsg(
        result === "shared"
          ? `Sent to ${who} via ${channel === "whatsapp" ? "WhatsApp" : "email"} ✓ and logged.`
          : SEND_RESULT_MESSAGE[result],
      );
    } finally {
      setBusy(false);
    }
  };
  const fileRef = useRef<HTMLInputElement>(null);

  const all = [...COMPANIES, ...custom];
  const rows: Row[] = [];
  for (const company of all) {
    const record = records[company.id];
    if (!record) continue;
    const people = record.contacts.filter((c) => c.name.trim() || c.email.trim() || c.phone.trim());
    if (people.length === 0) {
      if (record.status !== "Not visited" || record.notes.trim()) rows.push({ company, record, contact: null });
    } else {
      for (const contact of people) rows.push({ company, record, contact });
    }
  }
  rows.sort((a, b) => (b.record.updatedAt > a.record.updatedAt ? 1 : -1));
  const shown = filter === "All" ? rows : rows.filter((r) => r.record.status === filter);
  const counts = new Map<Status, number>();
  rows.forEach((r) => counts.set(r.record.status, (counts.get(r.record.status) ?? 0) + 1));

  const exportCsv = () => {
    const header = ["Company", "Name", "Role", "Email", "WhatsApp/Mobile", "Status", "Tags", "Next step", "Notes", "Last sent", "Updated"];
    const data = shown.map((r) => {
      const last = r.record.sent[r.record.sent.length - 1];
      return [
        r.company.co,
        r.contact?.name ?? "",
        r.contact?.role ?? "",
        r.contact?.email ?? "",
        r.contact?.phone ?? "",
        r.record.status,
        r.record.tags.join(" | "),
        formatNextStep(r.record.nextStep),
        r.record.notes,
        last ? `${last.channel} ${formatStamp(last.at)}` : "",
        r.record.updatedAt ? formatStamp(r.record.updatedAt) : "",
      ];
    });
    downloadText(`SolutionsLens_contacts_${new Date().toISOString().slice(0, 10)}.csv`, toCsv([header, ...data]), "text/csv;charset=utf-8");
  };

  const exportJson = () => {
    downloadText(
      `SolutionsLens_backup_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`,
      JSON.stringify(exportBackup(), null, 2),
      "application/json",
    );
    setMsg("Backup downloaded. Keep it somewhere safe (e.g. send it to yourself).");
  };

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!window.confirm("Import this backup? Matching companies on this device will be overwritten.")) return;
    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      setMsg(importBackup(parsed).message);
    } catch {
      setMsg("That file isn't valid JSON.");
    }
  };

  return (
    <main className="flex flex-col gap-4 px-4 pt-4">
      <h1 className="text-2xl font-bold">Contacts</h1>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Filter by status">
        {(["All", ...STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={filter === s}
            onClick={() => setFilter(s)}
            className={`min-h-12 shrink-0 rounded-full border px-4 text-base ${
              filter === s ? "border-emerald-400 bg-emerald-400 font-semibold text-slate-950" : "border-slate-600 text-slate-200"
            }`}
          >
            {s} ({s === "All" ? rows.length : (counts.get(s) ?? 0)})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button variant="primary" onClick={exportCsv} disabled={shown.length === 0}>
          <Download size={20} aria-hidden /> Export CSV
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
            No contacts yet. Open a booth workspace from the Route tab and add people in Notes.
          </p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((r, i) => {
            const phone = r.contact?.phone ?? "";
            return (
              <li key={`${r.company.id}-${i}`}>
                <Card className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-lg font-semibold text-slate-50">{r.contact?.name || "No contact captured"}</p>
                      <p className="text-base text-slate-300">
                        {r.contact?.role ? `${r.contact.role} · ` : ""}
                        {r.company.co}
                      </p>
                    </div>
                    <StatusPill status={r.record.status} />
                  </div>
                  {r.contact?.email && <p className="break-all text-base text-slate-200">{r.contact.email}</p>}
                  {phone && <p className="text-base text-slate-200">{phone}</p>}
                  {r.record.sent.length > 0 && (
                    <p className="text-base text-emerald-300">
                      Last sent: {formatStamp(r.record.sent[r.record.sent.length - 1]?.at ?? "")}
                    </p>
                  )}
                  {r.record.nextStep && <p className="text-base text-sky-200">Next: {formatNextStep(r.record.nextStep)}</p>}
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="whatsapp"
                      disabled={busy}
                      onClick={() => void send(r, "whatsapp")}
                      aria-label={`Send PDF and WhatsApp message to ${r.contact?.name || r.company.co}`}
                    >
                      <MessageCircle size={20} aria-hidden /> WhatsApp + PDF
                    </Button>
                    <Button
                      variant="primary"
                      disabled={busy}
                      onClick={() => void send(r, "gmail")}
                      aria-label={`Send PDF and email to ${r.contact?.name || r.company.co}`}
                    >
                      <Mail size={20} aria-hidden /> Email + PDF
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <AppLink href={`/company/${r.company.id}`} variant="secondary">
                      <FileText size={18} aria-hidden /> Open workspace
                    </AppLink>
                    {(() => {
                      const out = outgoingFor(r.company, r.record, r.contact);
                      return out.waDigits ? (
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
                      );
                    })()}
                  </div>
                  <p className="text-base text-slate-400">
                    The message is written for {r.contact?.name ? r.contact.name.split(" ")[0] : "them"}. Pick WhatsApp or Gmail in the
                    share sheet, then their chat.
                  </p>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
