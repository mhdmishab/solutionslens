"use client";

import { MessageSquareQuote, ShieldCheck, TriangleAlert } from "lucide-react";
import type { Company } from "@/data/companies";
import { interviewPrep, RESIDENCY_LABEL, whatYouToldMe, type Brief, type BriefNotes } from "@/lib/brief";
import type { MeProfile } from "@/lib/settings";
import FlowDiagram from "@/components/FlowDiagram";
import { Card, Chip, PrivateBadge, SectionTitle } from "@/components/ui";

type Props = { brief: Brief; notes: BriefNotes; presenter: boolean; company: Company; me: MeProfile };

function WithFills({ text }: { text: string }) {
  const parts = text.split(/(\[fill in:[^\]]*\])/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("[fill in:") ? (
          <mark key={i} className="rounded bg-amber-300 px-1 font-semibold text-slate-950">
            {p}
          </mark>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function PitchTab({ brief, notes, presenter, company, me }: Props) {
  const told = whatYouToldMe(notes);
  const prep = interviewPrep(company, me);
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

      {!presenter && (
        <Card>
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <MessageSquareQuote size={20} aria-hidden /> Interview prep: they may ask
            </span>
          </SectionTitle>
          <div className="flex flex-col gap-3">
            {prep.map((x) => (
              <details key={x.q} className="rounded-xl border border-slate-700 bg-slate-950 p-3">
                <summary className="min-h-8 cursor-pointer text-base font-semibold text-slate-50">{x.q}</summary>
                <p className="mt-2 text-base leading-relaxed text-slate-200">
                  <WithFills text={x.a} />
                </p>
              </details>
            ))}
          </div>
          <p className="mt-2 text-base text-slate-400">Fill visa, notice and salary in Settings → My answers.</p>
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
