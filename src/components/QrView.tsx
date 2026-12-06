"use client";

import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Sun, X } from "lucide-react";
import { ENGINEER, FIRST_NAME } from "@/config/engineer";
import { Button } from "@/components/ui";

type QrItem = { key: string; label: string; value: string; caption: string };

function vCard(): string {
  const parts = ENGINEER.name.trim().split(/\s+/);
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
  const first = parts.length > 1 ? parts.slice(0, -1).join(" ") : ENGINEER.name;
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(last)};${esc(first)};;;`,
    `FN:${esc(ENGINEER.name)}`,
    `TITLE:${esc(ENGINEER.title)}`,
    `EMAIL;TYPE=INTERNET:${ENGINEER.email}`,
  ];
  if (ENGINEER.whatsapp) lines.push(`TEL;TYPE=CELL:+${ENGINEER.whatsapp}`);
  lines.push(`URL:${ENGINEER.portfolioUrl}`);
  if (ENGINEER.linkedinUrl) lines.push(`X-SOCIALPROFILE;TYPE=linkedin:${ENGINEER.linkedinUrl}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}

export default function QrView({
  companyName,
  contactName,
  onClose,
  team = null,
}: {
  companyName: string;
  contactName: string;
  onClose: () => void;
  /** Client mode: show the team's website first. */
  team?: { name: string; website: string } | null;
}) {
  const items = useMemo<QrItem[]>(() => {
    const out: QrItem[] = [];
    if (team && team.website.trim()) {
      const w = team.website.trim();
      const url = /^https?:\/\//.test(w) ? w : `https://${w}`;
      out.push({ key: "team", label: team.name, value: url, caption: url });
    }
    if (ENGINEER.whatsapp) {
      const text = `Hi ${FIRST_NAME}, it's ${contactName || "[your name]"} from ${companyName}`;
      out.push({
        key: "wa",
        label: "WhatsApp me",
        value: `https://wa.me/${ENGINEER.whatsapp}?text=${encodeURIComponent(text)}`,
        caption: "Scan to open a WhatsApp chat with me",
      });
    }
    out.push({ key: "vcard", label: "Save contact", value: vCard(), caption: "Scan to save my contact card" });
    out.push({ key: "portfolio", label: "Portfolio", value: ENGINEER.portfolioUrl, caption: ENGINEER.portfolioUrl });
    if (ENGINEER.linkedinUrl) out.push({ key: "li", label: "LinkedIn", value: ENGINEER.linkedinUrl, caption: ENGINEER.linkedinUrl });
    if (ENGINEER.cvUrl) out.push({ key: "cv", label: "CV", value: ENGINEER.cvUrl, caption: "Scan to open my CV" });
    return out;
  }, [companyName, contactName, team]);

  const [active, setActive] = useState(0);
  const item = items[Math.min(active, items.length - 1)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="QR codes" className="fixed inset-0 z-50 flex flex-col bg-slate-950">
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <p className="flex items-center gap-2 text-base text-amber-200">
          <Sun size={20} aria-hidden /> Turn screen brightness up
        </p>
        <Button variant="secondary" onClick={onClose} aria-label="Close QR view" className="px-3">
          <X size={24} aria-hidden />
        </Button>
      </div>

      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3" role="tablist">
        {items.map((it, i) => (
          <button
            key={it.key}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
            className={`min-h-12 shrink-0 rounded-full border px-4 text-base ${
              i === active ? "border-white bg-white font-semibold text-slate-950" : "border-slate-600 text-slate-200"
            }`}
          >
            {it.label}
          </button>
        ))}
      </div>

      {item && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 pb-8">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5">
            <QRCodeSVG
              value={item.value}
              size={512}
              level="M"
              marginSize={2}
              bgColor="#ffffff"
              fgColor="#000000"
              style={{ width: "100%", height: "auto" }}
              title={item.label}
            />
          </div>
          <p className="text-center text-xl font-semibold text-white">{item.label}</p>
          <p className="break-all text-center text-base text-slate-300">{item.caption}</p>
        </div>
      )}
    </div>
  );
}
