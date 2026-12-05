"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Mail, MessageCircle, QrCode, RotateCcw, Send, Share2 } from "lucide-react";
import type { Company } from "@/data/companies";
import type { Brief } from "@/lib/brief";
import { digitsOnly, firstName, formatStamp, isE164, isValidEmail, normalizePhone } from "@/lib/format";
import { buildBriefPdf, pdfFileName } from "@/lib/pdf";
import { getRecord, updateRecord } from "@/lib/store";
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

type Props = { company: Company; brief: Brief; record: CompanyRecord; presenter: boolean };

export default function SendTab({ company, brief, record, presenter }: Props) {
  const contacts = record.contacts.filter((c) => c.name.trim() || c.email.trim() || c.phone.trim());
  const [ci, setCi] = useState(0);
  const contact = contacts[Math.min(ci, Math.max(contacts.length - 1, 0))] ?? null;

  const [subject, setSubject] = useState(() => record.draftSubject || brief.emailSubject);
  const [body, setBody] = useState(() => record.draftBody || brief.emailBody);
  const [wa, setWa] = useState(() => record.draftWhatsapp || brief.whatsappMessage);
  const [emailChannel, setEmailChannel] = useState<Channel>("gmail");
  const [waChannel, setWaChannel] = useState<Channel>("whatsapp");
  const [flash, setFlash] = useState("");
  const [qrOpen, setQrOpen] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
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
    flashTimer.current = setTimeout(() => setFlash(""), 2500);
  };

  const to = contact && isValidEmail(contact.email) ? contact.email.trim() : "";
  const phone = contact ? normalizePhone(contact.phone) : "";
  const waDigits = isE164(phone) ? digitsOnly(phone) : "";

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const mailtoUrl = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const waUrl = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(wa)}` : "";

  /** Re-address the generated greeting when a different contact is selected. */
  const selectContact = (i: number) => {
    setCi(i);
    const c = contacts[i];
    const name = c ? firstName(c.name) : "";
    if (!name) return;
    setBody((b) => b.replace(/^(Hi [^,\n]+,|Hello,)/, `Hi ${name},`));
    setWa((w) => w.replace(/^Hi( [^,\n]+)?, it's/, `Hi ${name}, it's`));
  };

  const markSent = (channel: Channel) => {
    updateRecord(company.id, {
      status: "Follow-up sent",
      sent: [...getRecord(company.id).sent, { channel, at: new Date().toISOString() }],
    });
    say(`Logged: follow-up sent via ${CHANNEL_LABEL[channel]}`);
  };

  const resetDrafts = () => {
    setSubject(brief.emailSubject);
    setBody(brief.emailBody);
    setWa(brief.whatsappMessage);
    updateRecord(company.id, { draftSubject: "", draftBody: "", draftWhatsapp: "" });
    say("Drafts reset to the generated text");
  };

  const pdfFile = (): File => {
    const doc = buildBriefPdf(company, brief);
    const blob = doc.output("blob");
    return new File([blob], pdfFileName(company), { type: "application/pdf" });
  };

  const downloadPdf = () => {
    setPdfBusy(true);
    try {
      buildBriefPdf(company, brief).save(pdfFileName(company));
    } finally {
      setPdfBusy(false);
    }
  };

  const sharePdf = async () => {
    setPdfBusy(true);
    try {
      const file = pdfFile();
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: file.name, text: `${company.co}: UAE-ready AI delivery brief` });
        if (!presenter) say("Shared — tap Mark as sent if you sent it");
      } else {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        say("Sharing files isn't supported here — downloaded instead");
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) say("Could not share the PDF");
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {flash && (
        <div role="status" className="sticky top-2 z-20 rounded-xl bg-emerald-400 px-4 py-3 text-base font-semibold text-slate-950">
          {flash}
        </div>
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
              </button>
            ))}
          </div>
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
            To: {to ? <span className="text-slate-50">{to}</span> : <span className="text-amber-200">add a valid email in Notes</span>}
          </p>
          <label className="flex flex-col gap-1 text-base text-slate-300">
            Subject
            <input
              className={inputClass}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              onBlur={() => updateRecord(company.id, { draftSubject: subject === brief.emailSubject ? "" : subject })}
            />
          </label>
          <label className="mt-2 flex flex-col gap-1 text-base text-slate-300">
            Body
            <textarea
              className={`${inputClass} min-h-72 py-3 font-mono text-[15px] leading-relaxed`}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onBlur={() => updateRecord(company.id, { draftBody: body === brief.emailBody ? "" : body })}
            />
          </label>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <LinkButton
              variant="primary"
              href={gmailUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setEmailChannel("gmail")}
            >
              <Mail size={20} aria-hidden /> Open in Gmail
            </LinkButton>
            <LinkButton
              href={mailtoUrl}
              onClick={() => setEmailChannel("mailto")}
            >
              <Send size={20} aria-hidden /> Open in mail app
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
          <Button variant="secondary" className="mt-2 w-full border-emerald-500/60" onClick={() => markSent(emailChannel)}>
            <Check size={20} aria-hidden /> Mark as sent ({CHANNEL_LABEL[emailChannel]})
          </Button>
        </Card>
      )}

      {!presenter && (
        <Card>
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <MessageCircle size={20} aria-hidden /> WhatsApp
            </span>
          </SectionTitle>
          <textarea
            className={`${inputClass} min-h-48 py-3 leading-relaxed`}
            value={wa}
            onChange={(e) => setWa(e.target.value)}
            onBlur={() => updateRecord(company.id, { draftWhatsapp: wa === brief.whatsappMessage ? "" : wa })}
            aria-label="WhatsApp message"
          />
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {waUrl ? (
              <LinkButton
                variant="whatsapp"
                href={waUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => setWaChannel("whatsapp")}
              >
                <MessageCircle size={20} aria-hidden /> Send on WhatsApp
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
          <Button variant="secondary" className="mt-2 w-full border-emerald-500/60" onClick={() => markSent(waChannel)}>
            <Check size={20} aria-hidden /> Mark as sent ({CHANNEL_LABEL[waChannel]})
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
        <SectionTitle>One-page PDF brief</SectionTitle>
        <p className="mb-3 text-base text-slate-300">
          Snapshot, UAE residency recommendation, orchestration flow and my track record. File: {pdfFileName(company)}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={downloadPdf} disabled={pdfBusy}>
            <Download size={20} aria-hidden /> Download
          </Button>
          <Button variant="primary" onClick={() => void sharePdf()} disabled={pdfBusy}>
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
          <SectionTitle>Sent log</SectionTitle>
          {record.sent.length === 0 ? (
            <p className="text-base text-slate-400">Nothing logged yet. A mail link can&apos;t confirm sending, so tap Mark as sent.</p>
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
        <QrView companyName={company.co} contactName={contact?.name.trim() ?? ""} onClose={() => setQrOpen(false)} />
      )}
    </div>
  );
}
