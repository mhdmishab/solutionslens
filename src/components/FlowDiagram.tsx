"use client";

import { Fragment } from "react";

const HIGHLIGHT: Record<string, string> = {
  "PII redaction": "border-amber-400/70 bg-amber-500/10",
  "Semantic cache": "border-sky-400/70 bg-sky-500/10",
  "HITL approval": "border-violet-400/70 bg-violet-500/10",
  "Action + audit log": "border-emerald-400/70 bg-emerald-500/10",
};

const HINT: Record<string, string> = {
  Input: "chat, WhatsApp, API, document",
  "PII redaction": "tokenise names, IDs, phones in the UAE region",
  "Validation rules": "deterministic schema + policy checks",
  "Semantic cache": "answer repeats without a model call",
  "LLM / agent": "only tokenised prompts reach the model",
  "HITL approval": "human approves actions that change data",
  "Action + audit log": "execute, then log who / what / why",
};

/** Vertical node flow drawn with HTML boxes and SVG arrows (fits a phone screen). */
export default function FlowDiagram({ nodes }: { nodes: readonly string[] }) {
  return (
    <ol className="flex flex-col items-stretch" aria-label="Guardrail and orchestration flow">
      {nodes.map((n, i) => (
        <Fragment key={n}>
          <li
            className={`rounded-xl border px-4 py-3 ${HIGHLIGHT[n] ?? "border-slate-600 bg-slate-950"}`}
          >
            <span className="block text-base font-semibold text-slate-50">
              {i + 1}. {n}
            </span>
            {HINT[n] && <span className="block text-base text-slate-300">{HINT[n]}</span>}
          </li>
          {i < nodes.length - 1 && (
            <li aria-hidden className="flex justify-center py-1">
              <svg width="20" height="22" viewBox="0 0 20 22" className="text-slate-400">
                <line x1="10" y1="0" x2="10" y2="15" stroke="currentColor" strokeWidth="2" />
                <polygon points="3,13 17,13 10,21" fill="currentColor" />
              </svg>
            </li>
          )}
        </Fragment>
      ))}
    </ol>
  );
}
