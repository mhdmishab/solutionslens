import type { Bucket, Company } from "@/data/companies";
import { ENGINEER, TRACK_RECORD, TRACK_RECORD_SHORT } from "@/config/engineer";
import { firstName, formatNextStep } from "@/lib/format";
import type { Contact, Tag } from "@/lib/types";

export type Brief = {
  opener: string; // private 30-second pitch
  questions: string[]; // private, 3 questions to ask them
  snapshot: { product: string; integrationSurface: string; buyerFriction: string };
  residency: { summary: string; region: string; controls: string[]; warnings: string[]; citations: string[] };
  orchestration: { summary: string; nodes: string[]; notes: string[] };
  emailSubject: string;
  emailBody: string;
  whatsappMessage: string;
  source: "template" | "ai";
};

/** What the brief may use from the booth notes. */
export type BriefNotes = {
  /** Key points about the company (bullet list from the Notes tab). */
  points: readonly string[];
  /** When false, the key points stay private (not in email / WhatsApp / PDF). */
  sharePoints: boolean;
  tags: readonly Tag[];
  notes: string;
  contacts: readonly Contact[];
  nextStep: string;
};

export const RESIDENCY_LABEL = "Proposed architecture — validate with your compliance team";
export const ORCHESTRATION_NODES: readonly string[] = [
  "Input",
  "PII redaction",
  "Validation rules",
  "Semantic cache",
  "LLM / agent",
  "HITL approval",
  "Action + audit log",
];
export const CACHE_NOTE = "Semantic cache: cuts cost for repeated queries — savings depend on traffic.";
export const REGION = "Azure UAE North (uaenorth) or AWS me-central-1 (UAE)";

type BucketTemplate = {
  integrationSurface: string;
  buyerFriction: string;
  proof: string;
  pitchAngle: (co: string) => string;
  questions: (co: string) => string[];
  control: string;
  orchestrationNote: string;
  subject: string;
};

const TEMPLATES: Record<Bucket, BucketTemplate> = {
  A: {
    integrationSurface: "CRM, WhatsApp / web chat, REST APIs, webhooks",
    buyerFriction: "Residency of customer conversations, hallucination risk, approval of agent actions",
    proof:
      "I've built WhatsApp Business API integrations and a RAG application (React + Node.js/Express + Qdrant + Gemini)",
    pitchAngle: (co) =>
      `so I can ship the CRM, WhatsApp and webhook glue that gets ${co}'s agents live with UAE customers, with residency and approvals handled.`,
    questions: (co) => [
      `Which channels do ${co}'s UAE customers use most (WhatsApp, web chat, voice), and where does that conversation data live today?`,
      "Which agent actions still need a human to approve them, and how do you log that for customers?",
      "Are you hiring full-stack or forward-deployed engineers in Dubai this quarter, and who should I follow up with?",
    ],
    control: "Conversation transcripts and embeddings retained in-region with a retention policy",
    orchestrationNote:
      "HITL approval: agent actions that touch the CRM or message a customer on WhatsApp wait for a human approver until accuracy and audit history justify more autonomy.",
    subject: "UAE-ready agent delivery",
  },
  B: {
    integrationSurface: "Cloud regions, tenant isolation, key management",
    buyerFriction: "Cross-border transfer; procurement asking where the data sits",
    proof: "I deploy on AWS and build enterprise apps on SQL Server/PostgreSQL, Docker and Node.js",
    pitchAngle: (co) =>
      `and I'd like to help ${co} answer the UAE procurement question "where does the data sit?" with a split-plane deployment in a UAE region.`,
    questions: (co) => [
      `When UAE buyers ask ${co} where their data sits, what is the answer today: a local region, a partner cloud or the roadmap?`,
      "Who builds customer-specific integrations here: your team, partners or the customer?",
      "Is a UAE entity or engineering team planned, and are you hiring engineers for it?",
    ],
    control: "Region pinning written into the tenant contract / DPA",
    orchestrationNote:
      "Region-pinned model endpoint: routing, caching and audit logs stay in the UAE region; only tokenised prompts cross to the model.",
    subject: "UAE data residency for your AI stack",
  },
  C: {
    integrationSurface: "Microsoft Graph, SharePoint, Power Automate, Dynamics / Odoo / SAP APIs",
    buyerFriction: "Permission-aware retrieval, invalid configurations, approval workflows",
    proof:
      "I modernised 36 legacy business processes into one modular enterprise application (React/SPFx, Node.js, SQL Server, SharePoint, Power Automate, AWS), and the reusable architecture cut development effort by about 35%",
    pitchAngle: (co) =>
      `which is exactly the Microsoft Graph / SharePoint / Power Automate work ${co}'s clients need to make AI permission-aware.`,
    questions: (co) => [
      `How does ${co} keep AI answers permission-aware across SharePoint and Dynamics / ERP data today?`,
      "What breaks most often in client Power Automate or ERP integrations: configurations, approvals or data quality?",
      "Are you staffing AI / full-stack engineers for UAE delivery, and who runs that hiring?",
    ],
    control: "Permission-aware retrieval that respects Microsoft Graph / SharePoint access control lists",
    orchestrationNote:
      "Microsoft Graph / SharePoint permission-aware retrieval: the retriever only returns documents the signed-in user can already open. Deterministic parameter validation: every Power Automate / ERP call is schema-checked before it runs, so invalid configurations are rejected, not guessed.",
    subject: "permission-aware AI on M365 / ERP",
  },
  D: {
    integrationSurface: "SIEM, identity, logs",
    buyerFriction: "Agent identities, prompt injection, audit evidence",
    proof:
      "I've built an enterprise insurance management application (React, API integrations, workflow data) and a RAG application (React + Node.js/Express + Qdrant + Gemini)",
    pitchAngle: (co) =>
      `and I'd like to help ${co} wrap AI agents in redaction, validation, human approval and audit logs that security teams can sign off.`,
    questions: (co) => [
      `How does ${co} give AI agents identities and least-privilege access in customer environments?`,
      "What audit evidence do UAE customers or regulators ask for when AI is in the loop?",
      "Do you have engineering roles in Dubai: product, solutions or forward-deployed?",
    ],
    control: "Agent service identities with least privilege, logged to the SIEM",
    orchestrationNote:
      "Prompt-injection screening and agent identity checks sit in the validation step; every decision lands in the audit log as evidence.",
    subject: "auditable AI agents",
  },
  IH: {
    integrationSurface: "Internal systems, ERP, document stores",
    buyerFriction: "Governance, change management, PDPL",
    proof:
      "I modernised 36 legacy business processes into one modular enterprise application (React/SPFx, Node.js, SQL Server, SharePoint, Power Automate, AWS), and the reusable architecture cut development effort by about 35%",
    pitchAngle: (co) => `and I'd like to help ${co} roll out agentic AI internally with governance built in from day one.`,
    questions: (co) => [
      `Which internal processes at ${co} are first in line for agentic AI, and who owns governance?`,
      "Where do your documents and ERP data live today, and is anything blocked by PDPL concerns?",
      "Is the AI / automation team hiring engineers in Dubai, and who should I speak to?",
    ],
    control: "Role-based access mirrored from the source systems, with change-managed rollout",
    orchestrationNote:
      "Change management: start with one process in read-only mode, then add approvals before any write-back to internal systems.",
    subject: "governed agentic AI in-house",
  },
};

const UAE_HQ = /uae|dubai|abu dhabi|sharjah/i;

function jurisdiction(hq: string): { label: string; citation: string } {
  if (/difc/i.test(hq)) {
    return { label: "DIFC Data Protection Law", citation: "DIFC Data Protection Law No. 5 of 2020" };
  }
  if (/adgm/i.test(hq)) {
    return { label: "ADGM Data Protection Regulations", citation: "ADGM Data Protection Regulations 2021" };
  }
  return {
    label: "UAE PDPL (mainland and free zones without their own data protection law, e.g. DMCC)",
    citation: "UAE PDPL: Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data",
  };
}

function sentence(s: string): string {
  const t = s.trim();
  if (!t) return "";
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function primaryContact(contacts: readonly Contact[]): Contact | null {
  return contacts.find((c) => c.name.trim() !== "") ?? null;
}

function linkLines(): string[] {
  const out = [`Portfolio: ${ENGINEER.portfolioUrl}`, `GitHub: ${ENGINEER.githubUrl}`];
  if (ENGINEER.linkedinUrl) out.push(`LinkedIn: ${ENGINEER.linkedinUrl}`);
  if (ENGINEER.cvUrl) out.push(`CV: ${ENGINEER.cvUrl}`);
  return out;
}

/** Phase 1: deterministic template brief. Phase 2 swaps this for /api/analyze with the same signature. */
export function getBrief(company: Company, notes: BriefNotes): Brief {
  const t = TEMPLATES[company.bucket];
  const co = company.co;
  const tags = new Set<Tag>(notes.tags);
  const isTier1 = company.tier === "1";
  const health = /health|medical/i.test(company.focus);
  const crossBorder = !UAE_HQ.test(company.hq) || company.bucket === "B";
  const jur = jurisdiction(company.hq);

  // ---------- opener ----------
  const opener = [
    `Hi, I'm ${ENGINEER.name.split(" ")[0]}, a Dubai-based full-stack and AI systems engineer, and I can join immediately.`,
    `I've read up on ${co} (${company.focus}).`,
    `${t.proof}, ${t.pitchAngle(co)}`,
    "I built this floor copilot for GITEX as live proof that I ship fast.",
    isTier1 ? "If useful, I can scope a small paid pilot in 2–4 weeks." : "",
    "Who leads engineering hiring here?",
  ]
    .filter(Boolean)
    .join(" ");

  // ---------- snapshot ----------
  const snapshot = {
    product: `${sentence(company.focus)} HQ: ${company.hq}.`,
    integrationSurface: t.integrationSurface,
    buyerFriction: t.buyerFriction,
  };

  // ---------- residency ----------
  const warnings: string[] = [];
  const citations: string[] = [jur.citation];
  if (crossBorder) {
    warnings.push(
      "Cross-border transfer: if personal data or prompts are processed outside the UAE, the UAE PDPL (Federal Decree-Law No. 45 of 2021, Articles 22–23) requires an adequate destination or another lawful transfer basis. Keep PII in the UAE region and send only tokenised prompts abroad.",
    );
    if (!citations.some((c) => c.includes("45 of 2021"))) {
      citations.push("UAE PDPL: Federal Decree-Law No. 45 of 2021, Articles 22–23 (cross-border transfer)");
    } else {
      citations.push("UAE PDPL Articles 22–23 (cross-border transfer)");
    }
  }
  if (health) {
    warnings.push(
      "Health data: UAE Federal Law No. 2 of 2019 (ICT in health fields) requires health data to be stored and processed inside the UAE unless an exception applies. Keep it fully in-region, embeddings included.",
    );
    citations.push("UAE Federal Law No. 2 of 2019 on the Use of ICT in Health Fields");
  }
  const residency = {
    summary: `Split-plane deployment for ${co} in ${REGION}: PII, documents and vector embeddings stay in the UAE region; only tokenised, PII-redacted prompts reach the model, and answers are re-identified inside the UAE boundary. Applicable regime (to confirm): ${jur.label}.`,
    region: REGION,
    controls: [
      "PII store and vector index hosted in the UAE region",
      "Tokenisation / PII redaction before any model call",
      "Customer-managed encryption keys (Azure Key Vault / AWS KMS) in-region",
      "Per-tenant isolation of data, indexes and caches",
      "Audit log of every prompt, retrieval and agent action",
      t.control,
    ],
    warnings,
    citations,
  };

  // ---------- orchestration ----------
  const orchNotes: string[] = [];
  if (isTier1) orchNotes.push("Fast-track: small paid pilot in 2–4 weeks.");
  orchNotes.push(CACHE_NOTE);
  orchNotes.push(t.orchestrationNote);
  if (company.bucket !== "C" && tags.has("Needs M365/WhatsApp integration")) {
    orchNotes.push(
      "Integration: Microsoft Graph / SharePoint permission-aware retrieval and WhatsApp Business API delivery, with deterministic parameter validation on every call.",
    );
  }
  const orchestration = {
    summary: `Wrap ${co}'s AI in a guarded pipeline: redact PII, validate parameters with deterministic rules, serve repeat questions from a semantic cache, and require human approval before any action that changes data or contacts a customer, with everything written to an audit log.`,
    nodes: [...ORCHESTRATION_NODES],
    notes: orchNotes,
  };

  // ---------- email ----------
  const contact = primaryContact(notes.contacts);
  const first = contact ? firstName(contact.name) : "";
  const greeting = first ? `Hi ${first},` : "Hello,";
  const next = formatNextStep(notes.nextStep);
  const noteText = notes.notes.trim().replace(/\s*\n+\s*/g, " ");

  const body: string[] = [
    greeting,
    "",
    `Thank you for your time at the ${co} stand at GITEX Global 2026.${noteText ? ` Recap of what we discussed: ${sentence(noteText)}` : ""}`,
  ];
  const shared = sharedPoints(notes);
  if (shared.length > 0) body.push("", "Key points I took away:", ...shared.map((p) => `- ${p}`));
  const tagLines: string[] = [];
  if (tags.has("Hiring now (AI/Full-Stack)")) {
    tagLines.push("You mentioned you're hiring for AI / full-stack roles. I'd love to be considered, and I can join immediately.");
  }
  if (tags.has("Needs M365/WhatsApp integration")) {
    tagLines.push(
      "On the M365 / WhatsApp integration you mentioned: I've built with Microsoft Graph, SharePoint Online/SPFx, Power Automate and the WhatsApp Business API, so I can contribute from week one.",
    );
  }
  if (tags.has("Asked for CV/portfolio")) {
    tagLines.push(
      ENGINEER.cvUrl
        ? `As requested, my CV is at ${ENGINEER.cvUrl} and my portfolio at ${ENGINEER.portfolioUrl}.`
        : `As requested, my portfolio is at ${ENGINEER.portfolioUrl}, and I'm happy to send my CV as a PDF.`,
    );
  }
  if (tagLines.length > 0) body.push("", ...tagLines);

  body.push("", "How I would approach it for you (proposed architecture, to validate with your compliance team):", orchestration.summary, residency.summary);
  if (tags.has("Needs UAE PDPL/cloud help")) {
    body.push(`Key controls: ${residency.controls.slice(0, 4).join("; ")}.`);
    if (warnings.length > 0) body.push(warnings[0] ?? "");
  }

  body.push("", "A bit about me:", ...TRACK_RECORD.map((f) => `- ${f}`));

  const ask = tags.has("Office visit agreed")
    ? `As agreed, I'd like to lock in a 15-minute visit at your office in the week of 14–18 December${next ? ` (you suggested ${next})` : ""}. Which slot works best?`
    : `Could we book a 15-minute visit at your office in the week of 14–18 December${next ? ` (for example ${next})` : ""}?`;
  body.push("", ask);
  if (tags.has("Follow up next week")) body.push("I'll also follow up next week as we discussed.");

  body.push("", ...linkLines(), "", "Best regards,", ENGINEER.name, ENGINEER.title, ENGINEER.email);
  if (ENGINEER.whatsapp) body.push(`WhatsApp: +${ENGINEER.whatsapp}`);

  const emailSubject = `Great meeting you at GITEX: ${co} + ${t.subject} (${ENGINEER.name})`;

  // ---------- WhatsApp ----------
  const wa: string[] = [
    `${first ? `Hi ${first}` : "Hi"}, it's ${ENGINEER.name.split(" ")[0]}. We met at the ${co} stand at GITEX.`,
  ];
  if (shared.length > 0) wa.push(`Key points I noted: ${shared.slice(0, 3).join("; ")}.`);
  if (tags.has("Hiring now (AI/Full-Stack)")) wa.push("You mentioned you're hiring for AI / full-stack roles, and I can join immediately.");
  if (tags.has("Asked for CV/portfolio")) wa.push(ENGINEER.cvUrl ? `My CV: ${ENGINEER.cvUrl}` : "Happy to send my CV as a PDF.");
  wa.push(
    `Quick recap: ${TRACK_RECORD_SHORT.join("; ")}.`,
    `For ${co}: ${REGION.split(" or ")[0]} split-plane setup (PII stays in the UAE) + a guarded agent pipeline with human approval and audit log.`,
    tags.has("Office visit agreed")
      ? `As agreed, could we fix the 15-minute office visit in the week of 14–18 Dec${next ? ` (${next})` : ""}?`
      : "Could I visit your office for 15 minutes in the week of 14–18 Dec?",
    `Portfolio: ${ENGINEER.portfolioUrl}`,
  );

  return {
    opener,
    questions: t.questions(co),
    snapshot,
    residency,
    orchestration,
    emailSubject,
    emailBody: body.join("\n"),
    whatsappMessage: wa.join("\n"),
    source: "template",
  };
}

/** Non-empty key points that may go into outgoing messages and the PDF. */
export function sharedPoints(notes: Pick<BriefNotes, "points" | "sharePoints">): string[] {
  if (!notes.sharePoints) return [];
  return notes.points.map((p) => p.trim()).filter(Boolean);
}

/** "What you told me" lines, built from key points + tags + notes. */
export function whatYouToldMe(notes: BriefNotes): string[] {
  const out: string[] = [...notes.points.map((p) => p.trim()).filter(Boolean), ...notes.tags];
  const text = notes.notes.trim();
  if (text) out.push(...text.split(/\n+/).map((l) => l.trim()).filter(Boolean));
  const next = formatNextStep(notes.nextStep);
  if (next) out.push(`Next step: ${next}`);
  return out;
}

// ---------- Job track extras ----------

export type JobQA = { q: string; a: string };

/** Five questions an interviewer at the booth is likely to ask, with prepared answers. */
export function interviewPrep(
  company: Company,
  me: { visaStatus: string; noticePeriod: string; salaryRange: string },
): JobQA[] {
  const t = TEMPLATES[company.bucket];
  const fill = (v: string, label: string) => (v.trim() ? v.trim() : `[fill in: ${label}]`);
  return [
    {
      q: "What's your visa status and notice period?",
      a: `${fill(me.visaStatus, "visa status")}. Notice period: ${fill(me.noticePeriod, "notice period")}. I'm in Dubai and can start right away.`,
    },
    {
      q: "What salary are you expecting?",
      a: `Around ${fill(me.salaryRange, "salary range, e.g. AED X–Y per month")}, depending on the role and package. I'm flexible for the right team.`,
    },
    {
      q: `Why ${company.co}?`,
      a: `Your focus on ${company.focus.replace(/\.$/, "")} matches what I've built. ${t.proof}.`,
    },
    {
      q: "What's the project you're proudest of?",
      a: "Modernising 36 legacy business processes into one modular enterprise application (React/SPFx, Node.js, SQL Server, SharePoint, Power Automate, AWS). The reusable architecture cut development effort by about 35%.",
    },
    {
      q: "You also work with an outsourcing team. Would you be committed to us?",
      a: "Yes. If I join you, this role is my full-time focus; the team runs independently. Answer this only if they raise it, never bring the team up yourself in a job conversation.",
    },
  ];
}

/** Day-3 and day-10 follow-up messages for the job track. */
export function jobFollowUps(company: Company, contacts: readonly Contact[]): { day3: string; day10: string } {
  const c = contacts.find((x) => x.name.trim() !== "");
  const hi = c ? `Hi ${firstName(c.name)}` : "Hi";
  const me = ENGINEER.name.split(" ")[0];
  return {
    day3: `${hi}, ${me} again. We met at the ${company.co} stand at GITEX. Just checking you received my note and portfolio (${ENGINEER.portfolioUrl}). Would a 15-minute call or office visit this week or next work?`,
    day10: `${hi}, a quick check-in from ${me}. I'm still keen on full-stack / AI roles at ${company.co} and can join immediately. If the timing isn't right, could you point me to the right person on the engineering side?`,
  };
}
