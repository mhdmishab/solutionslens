"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { BUCKET_LABEL, BUCKETS, isBucket, type Bucket, type DayKey } from "@/data/companies";
import { matchSkip } from "@/lib/skip";
import { addCustomCompany } from "@/lib/store";
import { navigate } from "@/lib/nav";
import SkipBanner from "@/components/SkipBanner";
import { Button, Card, inputClass } from "@/components/ui";

export default function AddCompanyForm({ day }: { day: DayKey }) {
  const [open, setOpen] = useState(false);
  const [co, setCo] = useState("");
  const [focus, setFocus] = useState("");
  const [bucket, setBucket] = useState<Bucket>("A");
  const [notes, setNotes] = useState("");
  const skip = matchSkip(co);

  const reset = () => {
    setCo("");
    setFocus("");
    setBucket("A");
    setNotes("");
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (co.trim() === "") return;
    const company = addCustomCompany({ co, focus, bucket, day, notes });
    reset();
    setOpen(false);
    navigate(`/company/${company.id}`);
  };

  if (!open) {
    return (
      <Button variant="secondary" className="w-full border-dashed" onClick={() => setOpen(true)}>
        <Plus size={20} aria-hidden /> Add a company I met
      </Button>
    );
  }

  return (
    <Card>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add a company I met</h2>
          <Button variant="ghost" aria-label="Close" onClick={() => setOpen(false)} className="px-3">
            <X size={22} aria-hidden />
          </Button>
        </div>
        <label className="flex flex-col gap-1 text-base">
          Company name
          <input className={inputClass} value={co} onChange={(e) => setCo(e.target.value)} required autoComplete="off" />
        </label>
        <SkipBanner match={skip} />
        <label className="flex flex-col gap-1 text-base">
          Focus / what they do
          <input className={inputClass} value={focus} onChange={(e) => setFocus(e.target.value)} autoComplete="off" />
        </label>
        <label className="flex flex-col gap-1 text-base">
          Bucket
          <select
            className={inputClass}
            value={bucket}
            onChange={(e) => {
              if (isBucket(e.target.value)) setBucket(e.target.value);
            }}
          >
            {BUCKETS.map((b) => (
              <option key={b} value={b}>
                {b} — {BUCKET_LABEL[b]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-base">
          Notes
          <textarea className={`${inputClass} min-h-24 py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <Button type="submit" variant="primary" disabled={co.trim() === ""}>
          Save and open workspace
        </Button>
      </form>
    </Card>
  );
}
