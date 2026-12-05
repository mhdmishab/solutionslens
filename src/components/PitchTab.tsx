"use client";

import { ShieldCheck, TriangleAlert } from "lucide-react";
import { RESIDENCY_LABEL, whatYouToldMe, type Brief, type BriefNotes } from "@/lib/brief";
import FlowDiagram from "@/components/FlowDiagram";
import { Card, Chip, PrivateBadge, SectionTitle } from "@/components/ui";

type Props = { brief: Brief; notes: BriefNotes; presenter: boolean };

export default function PitchTab({ brief, notes, presenter }: Props) {
  const told = whatYouToldMe(notes);
  return (
    <div className="flex flex-col gap-4">
      {!presenter && (
        <Card className="border-amber-500/40">
          <SectionTitle aside={<PrivateBadge />}>1 · Your opener</SectionTitle>
          <p className="text-lg leading-relaxed text-slate-50">{brief.opener}</p>
          <h3 className="mt-4 text-base font-semibold text-slate-200">Ask them</h3>
          <ol className="mt-1 flex list-decimal flex-col gap-2 pl-6 text-base text-slate-100">
            {brief.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Card>
      )}

      {!presenter && told.length > 0 && (
        <Card className="border-sky-500/40">
          <SectionTitle aside={<PrivateBadge />}>What you told me</SectionTitle>
          <ul className="flex list-disc flex-col gap-1 pl-6 text-base text-slate-100">
            {told.map((l, i) => (
              <li key={`${i}-${l}`}>{l}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <SectionTitle>{presenter ? "Product & stack snapshot" : "2 · Product & stack snapshot"}</SectionTitle>
        <dl className="flex flex-col gap-3 text-base">
          <div>
            <dt className="text-slate-400">Product</dt>
            <dd className="text-slate-50">{brief.snapshot.product}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Integration surface</dt>
            <dd className="text-slate-50">{brief.snapshot.integrationSurface}</dd>
          </div>
          <div>
            <dt className="text-slate-400">UAE buyer friction</dt>
            <dd className="text-slate-50">{brief.snapshot.buyerFriction}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <SectionTitle>{presenter ? "UAE data residency" : "3 · UAE data residency"}</SectionTitle>
        <Chip tone="amber" className="mb-3">
          {RESIDENCY_LABEL}
        </Chip>
        <p className="text-base text-slate-50">{brief.residency.summary}</p>
        <p className="mt-2 text-base">
          <span className="text-slate-400">Region: </span>
          <span className="font-semibold text-sky-200">{brief.residency.region}</span>
        </p>
        <ul className="mt-3 flex flex-col gap-1.5 text-base">
          {brief.residency.controls.map((c) => (
            <li key={c} className="flex gap-2">
              <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden />
              <span>{c}</span>
            </li>
          ))}
        </ul>
        {brief.residency.warnings.map((w) => (
          <div key={w} className="mt-3 flex gap-2 rounded-xl border border-amber-500/60 bg-amber-500/10 p-3 text-base text-amber-50">
            <TriangleAlert size={20} className="mt-0.5 shrink-0 text-amber-300" aria-hidden />
            <span>{w}</span>
          </div>
        ))}
        <h3 className="mt-3 text-base font-semibold text-slate-300">References</h3>
        <ul className="list-disc pl-6 text-base text-slate-300">
          {brief.residency.citations.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle>{presenter ? "Guardrail & orchestration upgrade" : "4 · Guardrail & orchestration upgrade"}</SectionTitle>
        <p className="mb-3 text-base text-slate-50">{brief.orchestration.summary}</p>
        <FlowDiagram nodes={brief.orchestration.nodes} />
        <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-6 text-base text-slate-200">
          {brief.orchestration.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
