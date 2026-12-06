"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, FileText, Mail, MessageCircle, QrCode, RotateCcw, Send, Share2 } from "lucide-react";
import type { Company } from "@/data/companies";
import { TRACK_LABEL, type Track } from "@/data/tracks";
import { firstName, formatStamp } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import {
  downloadPdf,
  gmailUrl,
  hasDetails,
  logSent,
  mailtoUrl,
  makePdfFile,
  outgoingFor,
  readdressEmail,
  readdressWhatsapp,
  SEND_RESULT_MESSAGE,
  sendWithPdf,
  waUrl,
} from "@/lib/share";
import { updateRecord } from "@/lib/store";
import type { Channel, CompanyRecord } from "@/lib/types";
import QrView from "@/components/QrView";
import { Button, Card, Chip, inputClass, LinkButton, PrivateBadge, SectionTitle } from "@/components/ui";

const CHANNEL_LABEL: Record<Channel, string> = {
  gmail: "Gmail",
  mailto: "Mail app",
  "copy-email": "Email (copied)",
  whatsapp: "WhatsApp",
  "copy-whatsapp": "WhatsApp (copied)",
  pdf: "PDF shared",
};

type WaKind = "first" | "day3" | "day10";
const WA_KIND_LABEL: Record<WaKind, string> = { first: "First message", day3: "Day 3 check-in", day10: "Day 10 nudge" };

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

type Props = { company: Company; record: CompanyRecord; track: Track; settings: Settings; presenter: boolean };

export default function SendTab({ company, record, track, settings, presenter }: Props) {
  const contacts = record.contacts.filter(hasDetails);
  const [ci, setCi] = useState(0);
  const contact = contacts[Math.min(ci, Math.max(contacts.length - 1, 0))] ?? null;
  const out = outgoingFor(company, record, contact, track, settings);
  const generated = outgoingFor(company, { ...record, draftSubject: "", draftBody: "", draftWhatsapp: "" }, contact, track, settings);

  const [subject, setSubject] = useState(out.subject);
  const [body, setBody] = useState(out.body);
  const [wa, setWa] = useState(out.whatsapp);
  const [waKind, setWaKind] = useState<WaKind>("first");
  const [emailChannel, setEmailChannel] = useState<Channel>("gmail");
  const [waChannel, setWaChannel] = useState<Channel>("whatsapp");
  const [flash, setFlash] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    },
    [],
  );

  const say = (msg: string) => {
    setFlash(msg);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(""), 4000);
  };

  const selectContact = (i: number) => {
    setCi(i);
    const name = contacts[i] ? firstName(contacts[i].name) : "";
    setBody((b) => readdressEmail(b, name));
    setWa((w) => readdressWhatsapp(w, name));
  };

  const pickWaKind = (k: WaKind) => {
    setWaKind(k);
    setWa(k === "first" ? out.whatsapp : out.followUps[k]);
  };

  const markSent = (channel: Channel) => {
    logSent(company.id, channel, track);
    say(`Logged: sent via ${CHANNEL_LABEL[channel]}`);
  };

  const resetDrafts = () => {
    setSubject(generated.subject);
    setBody(generated.body);
    setWa(generated.whatsapp);
    setWaKind("first");
    updateRecord(company.id, { draftSubject: "", draftBody: "", draftWhatsapp: "" }, track);
    say("Drafts reset to the generated text");
  };

  const pdfFile = () => makePdfFile(company, out, record, settings);

  const sendPdf = async (channel: "whatsapp" | "gmail") => {
    setBusy(true);
    try {
      const file = pdfFile();
      const result =
        channel === "whatsapp"
          ? await sendWithPdf({ file, title: file.name, text: wa, fallbackUrl: waUrl(out.waDigits, wa) })
          : await sendWithPdf({ file, title: subject, text: body, fallbackUrl: gmailUrl(out.to, subject, body), clipboard: out.to });
      if (result === "shared") logSent(company.id, channel, track);
      say(SEND_RESULT_MESSAGE[result]);
    } finally {
      setBusy(false);
    }
  };

  const sharePdfOnly = async () => {
    setBusy(true);
    try {
      const file = pdfFile();
      const result = await sendWithPdf({ file, title: file.name, text: file.name.replace(/_/g, " ").replace(/\.pdf$/, ""), clipboard: "" });
      say(result === "shared" ? "PDF shared" : result === "fallback" ? "Sharing files isn't supported here — downloaded instead" : SEND_RESULT_MESSAGE[result]);
    } finally {
      setBusy(false);
    }
  };

  const who = contact?.name ? firstName(contact.name) : "the person";
  const pdfLabel = track === "job" ? "Your one-page brief (CV-style)" : `${settings.team.name} capabilities one-pager`;

  return (
    <div className="flex flex-col gap-4">
      {flash && (
        <div role="status" className="sticky top-2 z-20 rounded-xl bg-emerald-400 px-4 py-3 text-base font-semibold text-slate-950">
          {flash}
        </div>
      )}

      {!presenter && (
        <p className={`text-base font-semibold ${track === "job" ? "text-sky-300" : "text-amber-300"}`}>
          {TRACK_LABEL[track]} messages · PDF: {pdfLabel}
        </p>
      )}

      {!presenter && contacts.length > 1 && (
        <Card>
          <SectionTitle>Send to</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {contacts.map((c, i) => (
              <button
                key={`${i}-${c.name}`}
                type="button"
                aria-pressed={i === ci}
                onClick={() => selectContact(i)}
                className={`min-h-12 rounded-full border px-4 text-base ${
                  i === ci ? "border-sky-400 bg-sky-400 font-semibold text-slate-950" : "border-slate-600 text-slate-200"
                }`}
              >
                {c.name || c.email || c.phone}
                {track === "client" && c.decides ? " ★" : ""}
              </button>
            ))}
          </div>
        </Card>
      )}

      {!presenter && contacts.length === 0 && (
        <p className="rounded-xl bg-amber-500/15 p-3 text-base text-amber-100">Add a contact in Notes first so messages are addressed to them.</p>
      )}

      {!presenter && (
        <Card>
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <MessageCircle size={20} aria-hidden /> WhatsApp
            </span>
          </SectionTitle>
          <div className="no-scrollbar -mx-1 mb-2 flex gap-2 overflow-x-auto px-1">
            {(["first", "day3", "day10"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={waKind === k}
                onClick={() => pickWaKind(k)}
                className={`min-h-12 shrink-0 rounded-full border px-4 text-base ${
                  waKind === k ? "border-green-400 bg-green-400 font-semibold text-slate-950" : "border-slate-600 text-slate-200"
                }`}
              >
                {WA_KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <textarea
            className={`${inputClass} min-h-48 py-3 leading-relaxed`}
            value={wa}
            onChange={(e) => setWa(e.target.value)}
            onBlur={() => {
              if (waKind === "first") updateRecord(company.id, { draftWhatsapp: wa === generated.whatsapp ? "" : wa }, track);
            }}
            aria-label="WhatsApp message"
          />
          <Button variant="whatsapp" className="mt-3 w-full text-lg" disabled={busy} onClick={() => void sendPdf("whatsapp")}>
            <FileText size={20} aria-hidden /> Send PDF + message on WhatsApp
          </Button>
          <p className="mt-1 text-base text-slate-400">
            Opens your share sheet: choose WhatsApp, then {who}&apos;s chat. The message is also copied, so paste it if it doesn&apos;t
            appear.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {out.waDigits ? (
              <LinkButton href={waUrl(out.waDigits, wa)} target="_blank" rel="noreferrer" onClick={() => setWaChannel("whatsapp")}>
                <MessageCircle size={20} aria-hidden /> Message only (opens their chat)
              </LinkButton>
            ) : (
              <Button disabled>Add their WhatsApp number in Notes</Button>
            )}
            <Button
              onClick={async () => {
                setWaChannel("copy-whatsapp");
                const ok = await copyText(wa);
                say(ok ? "Message copied" : "Copy failed — select and copy manually");
              }}
            >
              <Copy size={20} aria-hidden /> Copy
            </Button>
          </div>
          <Button variant="ghost" className="mt-2 w-full" onClick={() => markSent(waChannel)}>
            <Check size={20} aria-hidden /> Mark as sent ({CHANNEL_LABEL[waChannel]})
          </Button>
        </Card>
      )}

      {!presenter && (
        <Card>
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <Mail size={20} aria-hidden /> Email
            </span>
          </SectionTitle>
          <p className="mb-2 text-base text-slate-300">
            To: {out.to ? <span className="text-slate-50">{out.to}</span> : <span className="text-amber-200">add a valid email in Notes</span>}
          </p>
          <label className="flex flex-col gap-1 text-base text-slate-300">
            Subject
            <input
              className={inputClass}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onBlur={() => updateRecord(company.id, { draftSubject: subject === generated.subject ? "" : subject }, track)}
            />
          </label>
          <label className="mt-2 flex flex-col gap-1 text-base text-slate-300">
            Body
            <textarea
              className={`${inputClass} min-h-72 py-3 font-mono text-[15px] leading-relaxed`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onBlur={() => updateRecord(company.id, { draftBody: body === generated.body ? "" : body }, track)}
            />
          </label>
          <Button variant="primary" className="mt-3 w-full text-lg" disabled={busy} onClick={() => void sendPdf("gmail")}>
            <FileText size={20} aria-hidden /> Send PDF + email (share sheet)
          </Button>
          <p className="mt-1 text-base text-slate-400">
            Choose Gmail in the share sheet: the PDF is attached and the body filled in.{" "}
            {out.to ? `Paste ${out.to} in To (it's copied for you).` : ""}
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <LinkButton href={gmailUrl(out.to, subject, body)} target="_blank" rel="noreferrer" onClick={() => setEmailChannel("gmail")}>
              <Mail size={20} aria-hidden /> Gmail (no PDF)
            </LinkButton>
            <LinkButton href={mailtoUrl(out.to, subject, body)} onClick={() => setEmailChannel("mailto")}>
              <Send size={20} aria-hidden /> Mail app (no PDF)
            </LinkButton>
            <Button
              onClick={async () => {
                setEmailChannel("copy-email");
                const ok = await copyText(`Subject: ${subject}\n\n${body}`);
                say(ok ? "Email copied" : "Copy failed — select and copy manually");
              }}
            >
              <Copy size={20} aria-hidden /> Copy
            </Button>
          </div>
          <Button variant="ghost" className="mt-2 w-full" onClick={() => markSent(emailChannel)}>
            <Check size={20} aria-hidden /> Mark as sent ({CHANNEL_LABEL[emailChannel]})
          </Button>
        </Card>
      )}

      <Card>
        <SectionTitle>
          <span className="inline-flex items-center gap-2">
            <QrCode size={20} aria-hidden /> Scan to connect
          </span>
        </SectionTitle>
        <p className="mb-3 text-base text-slate-300">Large QR codes for WhatsApp, my contact card, portfolio and more.</p>
        <Button variant="primary" className="w-full" onClick={() => setQrOpen(true)}>
          <QrCode size={22} aria-hidden /> Open QR view
        </Button>
      </Card>

      <Card>
        <SectionTitle>{pdfLabel}</SectionTitle>
        <p className="mb-3 text-base text-slate-300">
          {track === "job"
            ? "Snapshot, your key points, UAE residency recommendation, orchestration flow and your track record."
            : "Who we are, services, delivered work, what we can build, how we work, and a call-to-action with your contact links."}{" "}
          Links are clickable.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => downloadPdf(pdfFile())} disabled={busy}>
            <Download size={20} aria-hidden /> Download
          </Button>
          <Button variant="primary" onClick={() => void sharePdfOnly()} disabled={busy}>
            <Share2 size={20} aria-hidden /> Share
          </Button>
        </div>
        {!presenter && (
          <Button variant="ghost" className="mt-2 w-full" onClick={() => markSent("pdf")}>
            <Check size={20} aria-hidden /> Mark PDF as sent
          </Button>
        )}
      </Card>

      {!presenter && (
        <Card>
          <SectionTitle>Sent log ({TRACK_LABEL[track]})</SectionTitle>
          {record.sent.length === 0 ? (
            <p className="text-base text-slate-400">Nothing logged yet. Share-sheet sends are logged automatically; for plain links tap Mark as sent.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-base">
              {[...record.sent].reverse().map((s) => (
                <li key={s.at} className="flex items-center justify-between gap-2">
                  <Chip tone="emerald">{CHANNEL_LABEL[s.channel]}</Chip>
                  <span className="text-slate-300">{formatStamp(s.at)}</span>
                </li>
              ))}
            </ul>
          )}
          <Button variant="ghost" className="mt-3 w-full" onClick={resetDrafts}>
            <RotateCcw size={18} aria-hidden /> Reset email & WhatsApp to generated text
          </Button>
        </Card>
      )}

      {qrOpen && (
        <QrView
          companyName={company.co}
          contactName={contact?.name.trim() ?? ""}
          onClose={() => setQrOpen(false)}
          team={track === "client" ? { name: settings.team.name, website: settings.team.website } : null}
        />
      )}
    </div>
  );
}
