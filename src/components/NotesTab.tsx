"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRightLeft, Check, Plus, Trash2, X } from "lucide-react";
import { TRACK_LABEL, type Track } from "@/data/tracks";
import { formatClock, isE164, isValidEmail, normalizePhone } from "@/lib/format";
import { getRecord, saveRecord, updateRecord } from "@/lib/store";
import {
  emptyContact,
  MAX_CONTACTS,
  STATUSES_BY_TRACK,
  TAGS_BY_TRACK,
  type CompanyRecord,
  type Contact,
  type Status,
  type Tag,
} from "@/lib/types";
import { Button, Card, inputClass, PrivateBadge, SectionTitle } from "@/components/ui";

type Draft = Pick<CompanyRecord, "contacts" | "points" | "sharePoints" | "tags" | "notes" | "nextStep" | "status" | "dealValue">;

function draftOf(r: CompanyRecord): Draft {
  return {
    contacts: r.contacts,
    points: r.points,
    sharePoints: r.sharePoints,
    tags: r.tags,
    notes: r.notes,
    nextStep: r.nextStep,
    status: r.status,
    dealValue: r.dealValue,
  };
}

const POINT_PLACEHOLDER: Record<Track, string> = {
  job: "e.g. Building Arabic voice agents on WhatsApp",
  client: "e.g. Customers keep asking for an Odoo connector",
};

export default function NotesTab({ id, track, presenter }: { id: number; track: Track; presenter: boolean }) {
  const other: Track = track === "job" ? "client" : "job";
  const [draft, setDraft] = useState<Draft>(() => draftOf(getRecord(id, track)));
  const [savedAt, setSavedAt] = useState<string>(() => getRecord(id, track).updatedAt);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [newPoint, setNewPoint] = useState("");
  const [copied, setCopied] = useState("");
  const latest = useRef<Draft>(draft);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (!dirty.current) return;
    dirty.current = false;
    // Merge onto the newest stored record so fields owned by other tabs (sent log, drafts, AI) survive.
    const ok = saveRecord(id, { ...getRecord(id, track), ...latest.current }, track);
    setFailed(!ok);
    setPending(false);
    setSavedAt(getRecord(id, track).updatedAt);
  }, [id, track]);

  const update = useCallback(
    (patch: Partial<Draft>) => {
      setDraft((prev) => {
        const next = { ...prev, ...patch };
        latest.current = next;
        return next;
      });
      dirty.current = true;
      setPending(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 500);
    },
    [flush],
  );

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const setContact = (i: number, patch: Partial<Contact>) => {
    update({ contacts: draft.contacts.map((c, idx) => (idx === i ? { ...c, ...patch } : c)) });
  };

  /** Adds this person to the other track's contacts (no retyping). */
  const copyToOther = (c: Contact) => {
    const rec = getRecord(id, other);
    const filled = rec.contacts.filter((x) => x.name.trim() || x.email.trim() || x.phone.trim());
    const exists = filled.some(
      (x) =>
        (c.email.trim() && x.email.trim().toLowerCase() === c.email.trim().toLowerCase()) ||
        (c.phone.trim() && normalizePhone(x.phone) === normalizePhone(c.phone)) ||
        (c.name.trim() && x.name.trim().toLowerCase() === c.name.trim().toLowerCase()),
    );
    if (exists) {
      setCopied(`${c.name || "This contact"} is already in ${TRACK_LABEL[other]}.`);
      return;
    }
    if (filled.length >= MAX_CONTACTS) {
      setCopied(`${TRACK_LABEL[other]} already has ${MAX_CONTACTS} contacts.`);
      return;
    }
    updateRecord(id, { contacts: [...filled, { ...c, decides: false }] }, other);
    setCopied(`Added ${c.name || "contact"} to ${TRACK_LABEL[other]}.`);
  };

  const addPoint = () => {
    const text = newPoint.trim();
    if (!text) return;
    update({ points: [...draft.points, text] });
    setNewPoint("");
  };

  const toggleTag = (t: Tag) => {
    const has = draft.tags.includes(t);
    const tags = has ? draft.tags.filter((x) => x !== t) : [...draft.tags, t];
    const patch: Partial<Draft> = { tags };
    if (!has && t === "Office visit agreed" && draft.status !== "Follow-up sent") patch.status = "Office visit booked";
    else if (!has && t === "Wants a call" && ["Not visited", "Met at booth", "Introduced"].includes(draft.status)) patch.status = "Asked to call";
    else if (!has && draft.status === "Not visited") patch.status = "Met at booth";
    update(patch);
  };

  const indicator = failed ? (
    <span className="text-base text-red-300">Not saved — storage blocked</span>
  ) : pending ? (
    <span className="text-base text-slate-400">Saving…</span>
  ) : savedAt ? (
    <span className="inline-flex items-center gap-1 text-base text-emerald-300">
      Saved <Check size={18} aria-hidden /> {formatClock(savedAt)}
    </span>
  ) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between" aria-live="polite">
        <span className={`text-base font-semibold ${track === "job" ? "text-sky-300" : "text-amber-300"}`}>
          {TRACK_LABEL[track]} notes
        </span>
        {indicator}
      </div>

      {!presenter && (
        <Card>
          <SectionTitle>{track === "job" ? "Key points about the company" : "Key points about their product & needs"}</SectionTitle>
          {draft.points.length > 0 && (
            <ul className="mb-3 flex flex-col gap-2">
              {draft.points.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span aria-hidden className="mt-3 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                  <textarea
                    className={`${inputClass} min-h-12 flex-1 py-2.5`}
                    rows={Math.min(4, Math.max(1, Math.ceil(pt.length / 40)))}
                    value={pt}
                    aria-label={`Key point ${i + 1}`}
                    onChange={(e) => update({ points: draft.points.map((p, idx) => (idx === i ? e.target.value : p)) })}
                    onBlur={() => {
                      if (pt.trim() === "") update({ points: draft.points.filter((_, idx) => idx !== i) });
                    }}
                  />
                  <Button
                    variant="ghost"
                    className="px-3 text-red-300"
                    aria-label={`Remove key point ${i + 1}`}
                    onClick={() => update({ points: draft.points.filter((_, idx) => idx !== i) })}
                  >
                    <X size={20} aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input
              className={`${inputClass} flex-1`}
              placeholder={POINT_PLACEHOLDER[track]}
              value={newPoint}
              onChange={(e) => setNewPoint(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addPoint();
                }
              }}
              enterKeyHint="done"
              aria-label="New key point"
            />
            <Button variant="primary" onClick={addPoint} disabled={newPoint.trim() === ""} aria-label="Add key point" className="px-4">
              <Plus size={22} aria-hidden />
            </Button>
          </div>
          <label className="mt-3 flex min-h-12 items-center gap-3 text-base text-slate-200">
            <input
              type="checkbox"
              className="h-6 w-6 accent-emerald-400"
              checked={draft.sharePoints}
              onChange={(e) => update({ sharePoints: e.target.checked })}
            />
            Include these points in the email, WhatsApp and PDF
          </label>
        </Card>
      )}

      <Card>
        <SectionTitle>{presenter ? "Your contact details" : "Contacts"}</SectionTitle>
        {presenter && <p className="mb-3 text-base text-slate-300">Please add your name and how I can reach you. Thank you!</p>}
        <div className="flex flex-col gap-5">
          {draft.contacts.map((c, i) => {
            const emailBad = c.email.trim() !== "" && !isValidEmail(c.email);
            const phoneBad = c.phone.trim() !== "" && !isE164(normalizePhone(c.phone));
            const filled = Boolean(c.name.trim() || c.email.trim() || c.phone.trim());
            return (
              <fieldset key={i} className="flex flex-col gap-2 rounded-xl border border-slate-700 p-3">
                <legend className="px-1 text-base font-semibold text-slate-300">Contact {i + 1}</legend>
                <input
                  className={inputClass}
                  placeholder="Name"
                  value={c.name}
                  onChange={(e) => setContact(i, { name: e.target.value })}
                  autoComplete="off"
                  autoCapitalize="words"
                />
                <input
                  className={inputClass}
                  placeholder={track === "job" ? "Role (e.g. CTO, Head of Engineering)" : "Role (e.g. CTO, Partnerships)"}
                  value={c.role}
                  onChange={(e) => setContact(i, { role: e.target.value })}
                  autoComplete="off"
                />
                <input
                  className={`${inputClass} ${emailBad ? "border-red-500" : ""}`}
                  placeholder="Email"
                  type="email"
                  inputMode="email"
                  autoCapitalize="none"
                  value={c.email}
                  onChange={(e) => setContact(i, { email: e.target.value.trim() })}
                  aria-invalid={emailBad}
                />
                {emailBad && <p className="text-base text-red-300">That email doesn&apos;t look valid.</p>}
                <input
                  className={`${inputClass} ${phoneBad ? "border-amber-500" : ""}`}
                  placeholder="WhatsApp / mobile (05X… or +971…)"
                  type="tel"
                  inputMode="tel"
                  value={c.phone}
                  onChange={(e) => setContact(i, { phone: e.target.value })}
                  onBlur={(e) => setContact(i, { phone: normalizePhone(e.target.value) })}
                />
                {phoneBad && <p className="text-base text-amber-200">Use international format, e.g. +971 50 123 4567.</p>}
                {track === "client" && !presenter && (
                  <label className="flex min-h-12 items-center gap-3 text-base text-slate-200">
                    <input
                      type="checkbox"
                      className="h-6 w-6 accent-amber-400"
                      checked={c.decides}
                      onChange={(e) => setContact(i, { decides: e.target.checked })}
                    />
                    Decides on outsourcing (CTO / engineering / partnerships)
                  </label>
                )}
                {!presenter && (
                  <div className="flex flex-wrap gap-2">
                    {filled && (
                      <Button variant="ghost" className="text-slate-200" onClick={() => copyToOther(c)}>
                        <ArrowRightLeft size={18} aria-hidden /> Also add to {TRACK_LABEL[other]}
                      </Button>
                    )}
                    {draft.contacts.length > 1 && (
                      <Button
                        variant="ghost"
                        className="text-red-300"
                        onClick={() => update({ contacts: draft.contacts.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={18} aria-hidden /> Remove
                      </Button>
                    )}
                  </div>
                )}
              </fieldset>
            );
          })}
        </div>
        {copied && <p className="mt-2 text-base text-emerald-300">{copied}</p>}
        {draft.contacts.length < MAX_CONTACTS && (
          <Button variant="secondary" className="mt-3 w-full" onClick={() => update({ contacts: [...draft.contacts, emptyContact()] })}>
            <Plus size={20} aria-hidden /> Add another contact
          </Button>
        )}
      </Card>

      {!presenter && (
        <>
          <Card>
            <SectionTitle aside={<PrivateBadge />}>Tags</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {TAGS_BY_TRACK[track].map((t) => {
                const on = draft.tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleTag(t)}
                    className={`min-h-12 rounded-full border px-4 text-base ${
                      on ? "border-emerald-400 bg-emerald-400 font-semibold text-slate-950" : "border-slate-600 bg-slate-950 text-slate-200"
                    }`}
                  >
                    {on ? "✓ " : ""}
                    {t}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <SectionTitle aside={<PrivateBadge />}>Private notes</SectionTitle>
            <textarea
              className={`${inputClass} min-h-40 py-3 leading-relaxed`}
              placeholder={track === "job" ? "Pain points, their stack, agreed day/time…" : "Their backlog, budget hints, who decides, timing…"}
              value={draft.notes}
              onChange={(e) => update({ notes: e.target.value })}
            />
            <label className="mt-3 flex flex-col gap-1 text-base text-slate-300">
              Next step / follow-up (date & time)
              <input
                type="datetime-local"
                className={inputClass}
                value={draft.nextStep}
                onChange={(e) => update({ nextStep: e.target.value })}
              />
            </label>
            {track === "client" && (
              <label className="mt-3 flex flex-col gap-1 text-base text-slate-300">
                Estimated deal value (optional)
                <input
                  className={inputClass}
                  placeholder="e.g. AED 40k or 3 months × 2 devs"
                  value={draft.dealValue}
                  onChange={(e) => update({ dealValue: e.target.value })}
                />
              </label>
            )}
          </Card>

          <Card>
            <SectionTitle>Stage</SectionTitle>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Stage">
              {STATUSES_BY_TRACK[track].map((s: Status) => {
                const on = draft.status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => update({ status: s })}
                    className={`min-h-12 rounded-xl border px-3 text-base ${
                      on ? "border-sky-400 bg-sky-400 font-semibold text-slate-950" : "border-slate-600 bg-slate-950 text-slate-200"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
