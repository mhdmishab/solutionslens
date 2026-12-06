"use client";

import { useState } from "react";
import { Lightbulb, MessageSquareQuote, Search, Sparkles, TriangleAlert } from "lucide-react";
import type { Company } from "@/data/companies";
import { FIT_WHY, fitOf } from "@/data/tracks";
import { aiUpToDate, generateClientAi } from "@/lib/ai";
import { getClientBrief, readClientAi } from "@/lib/clientBrief";
import { formatStamp } from "@/lib/format";
import { hasFill, type Settings } from "@/lib/settings";
import { notesOf } from "@/lib/share";
import { updateRecord } from "@/lib/store";
import type { CompanyRecord } from "@/lib/types";
import { Button, Card, Chip, PrivateBadge, SectionTitle } from "@/components/ui";

type Props = { company: Company; record: CompanyRecord; settings: Settings; presenter: boolean };

/** Highlights "[fill in: …]" placeholders so you never improvise numbers. */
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

export default function ClientBriefTab({ company, record, settings, presenter }: Props) {
  const ai = readClientAi(record.ai);
  const brief = getClientBrief(company, notesOf(record), settings.team, ai);
  const fit = fitOf(company);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const anyFill = brief.qa.some((x) => hasFill(x.a));
  const upToDate = aiUpToDate(company, record, settings);

  const runAi = async () => {
    setBusy(true);
    setMsg("");
    const r = await generateClientAi(company, record, settings);
    setMsg(r.message);
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {!presenter && (fit === "job" || fit === "competitor") && (
        <div
          role="alert"
          className={`flex gap-3 rounded-xl border-2 p-3 text-base ${
            fit === "competitor" ? "border-red-500 bg-red-600/20 text-red-50" : "border-amber-500 bg-amber-500/15 text-amber-50"
          }`}
        >
          <TriangleAlert size={22} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            <strong>{fit === "competitor" ? "Competitor: don't mention the team here." : "Job target: low chance as a client."}</strong>{" "}
            {FIT_WHY[fit]}
          </p>
        </div>
      )}

      <Card>
        <SectionTitle
          aside={
            !presenter && (
              <Chip tone={brief.source === "ai" ? "violet" : "slate"}>{brief.source === "ai" ? "AI" : "Template"}</Chip>
            )
          }
        >
          About the company & product
        </SectionTitle>
        <dl className="flex flex-col gap-3 text-base">
          <div>
            <dt className="text-slate-400">Company</dt>
            <dd className="text-slate-50">{brief.about}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Product</dt>
            <dd className="text-slate-50">{brief.product}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Who buys it</dt>
            <dd className="text-slate-50">{brief.customers}</dd>
          </div>
          {company.web && (
            <div>
              <dt className="text-slate-400">Website</dt>
              <dd>
                <a className="break-all text-sky-300 underline" href={company.web} target="_blank" rel="noreferrer">
                  {company.web}
                </a>
              </dd>
            </div>
          )}
        </dl>
        {!presenter && (
          <>
            <h3 className="mt-4 text-base font-semibold text-slate-200">Where {settings.team.name} could help</h3>
            <ul className="mt-1 flex list-disc flex-col gap-1 pl-6 text-base text-slate-100">
              {brief.whereWeHelp.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2">
              <Button variant="secondary" onClick={() => void runAi()} disabled={busy || upToDate}>
                <Sparkles size={20} aria-hidden />{" "}
                {busy ? "Thinking…" : upToDate ? "AI brief is up to date" : ai ? "Update AI brief (notes changed)" : "Improve with AI (needs signal)"}
              </Button>
              <p className="text-sm text-slate-500">
                Uses a few hundred tokens per company and only runs when you tap. Tips, questions and Q&A from your profile cost nothing.
              </p>
              {ai && (
                <div className="flex items-center justify-between gap-2 text-base text-slate-400">
                  <span>AI brief from {formatStamp(ai.generatedAt)}</span>
                  <button type="button" className="min-h-12 px-2 text-slate-300 underline" onClick={() => updateRecord(company.id, { ai: "" }, "client")}>
                    Use template
                  </button>
                </div>
              )}
              {msg && <p className="text-base text-slate-200">{msg}</p>}
            </div>
          </>
        )}
      </Card>

      {!presenter && (
        <Card className="border-amber-500/40">
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <Lightbulb size={20} aria-hidden /> 5 tips for this booth
            </span>
          </SectionTitle>
          <ol className="flex list-decimal flex-col gap-2 pl-6 text-base text-slate-100">
            {brief.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
        </Card>
      )}

      {!presenter && (
        <Card>
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <Search size={20} aria-hidden /> Ask them
            </span>
          </SectionTitle>
          <ol className="flex list-decimal flex-col gap-2 pl-6 text-base text-slate-100">
            {brief.askThem.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </Card>
      )}

      {!presenter && (
        <Card>
          <SectionTitle aside={<PrivateBadge />}>
            <span className="inline-flex items-center gap-2">
              <MessageSquareQuote size={20} aria-hidden /> They may ask you
            </span>
          </SectionTitle>
          {anyFill && (
            <p className="mb-3 rounded-xl bg-amber-500/15 p-3 text-base text-amber-100">
              Yellow parts are missing from your team profile. Fill them in Settings → Team profile before you go.
            </p>
          )}
          <div className="flex flex-col gap-3">
            {brief.qa.map((x, i) => (
              <details key={x.q} className="rounded-xl border border-slate-700 bg-slate-950 p-3" open={i < 2}>
                <summary className="min-h-8 cursor-pointer text-base font-semibold text-slate-50">{x.q}</summary>
                <p className="mt-2 text-base leading-relaxed text-slate-200">
                  <WithFills text={x.a} />
                </p>
              </details>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
