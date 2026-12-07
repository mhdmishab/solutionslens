import type { Bucket, Company } from "@/data/companies";
import { ENGINEER } from "@/config/engineer";
import { firstName, formatNextStep } from "@/lib/format";
import type { Contact, Tag } from "@/lib/types";

export type Brief = {
  opener: string; // private 30-second pitch
  questions: string[]; // private, 3 questions to ask them
  snapshot: { product: string; integrationSurface: string; buyerFriction: string };
  residency: { summary: string; region: string; controls: string[]; warnings: string[]; citations: string[] };
  orchestration: { summary: string; nodes: string[]; notes: string[] };
  /** Short topic of the conversation, e.g. "AI on Microsoft 365 and ERP data". */
  topic: string;
  /** Why their technology is interesting, in a peer's voice. */
  interest: string;
  /** Three ideas / open questions worth exploring for them. */
  ideas: string[];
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
  topic: string;
  interest: (co: string) => string;
  ideas: (co: string) => string[];
};

const TEMPLATES: Record<Bucket, BucketTemplate> = {
  A: {
    topic: "AI agents on WhatsApp and web chat",
    interest: (co) =>
      `What I find most interesting about ${co} is the step from an agent that answers to one that acts: updating the CRM, confirming an order on WhatsApp. That hand-off, and knowing when a human should approve it, is where most of the real engineering is.`,
    ideas: (co) => [
      "Approval tiers: let the agent act alone on low-risk steps and queue the rest for a person, then loosen it as the audit history builds up.",
      "Keep conversation data and embeddings in a UAE region, so the residency question is answered before procurement asks it.",
      `Reusable connectors (CRM, WhatsApp, webhooks) so each new ${co} customer goes live in days rather than weeks.`,
    ],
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
    topic: "where customer data sits in the UAE",
    interest: (co) =>
      `The question I keep coming back to after talking with ${co} is the one UAE buyers always ask first: where does the data sit? Answering it cleanly, without giving up the model quality customers expect, is an interesting design problem.`,
    ideas: (co) => [
      "Split-plane setup: customer data, documents and embeddings stay in a UAE region, and only redacted prompts reach the model.",
      "Region pinning written into the contract, so the sales team has a one-line answer for procurement.",
      "Per-tenant isolation of data, indexes and caches, which also keeps costs visible per customer.",
    ],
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
    topic: "AI on Microsoft 365 and ERP data",
    interest: (co) =>
      `What I keep coming back to with ${co} is how much of the AI work is really integration work: getting answers that only use the documents a person can already open, and making sure an automated ERP or Power Automate step never runs with a bad configuration.`,
    ideas: (co) => [
      "Permission-aware retrieval that follows SharePoint and Microsoft Graph access rules, so AI answers never leak documents.",
      "Validate every ERP or Power Automate call against a schema before it runs, and log the result.",
      "Start each client with one process in read-only mode, then add approvals before anything writes back.",
    ],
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
    topic: "securing AI agents",
    interest: (co) =>
      `Talking with ${co} made me think about AI agents as a new kind of identity: they need least-privilege access, they can be tricked by what they read, and security teams want evidence of what they did. That is a problem I find genuinely interesting.`,
    ideas: (co) => [
      "Give each agent its own service identity with least privilege, and send its actions to the SIEM.",
      "Screen inputs for prompt injection before the agent acts, not after.",
      "An audit trail of every prompt, retrieval and action, in a form a regulator can read.",
    ],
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
    topic: "rolling out AI internally",
    interest: (co) =>
      `What I found interesting at ${co} is that the hard part of internal AI is rarely the model; it is choosing the first process, wiring it to the systems people already use, and keeping governance in place as it grows.`,
    ideas: (co) => [
      "Pick one high-volume process, run it read-only first, then add approvals before any write-back.",
      "Mirror access rights from the source systems so nobody sees more through AI than they could before.",
      "Keep documents and embeddings in the UAE to stay on the right side of PDPL from day one.",
    ],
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

/** "Rolling out…" -> "rolling out…", but leaves "AI…" / "SAP…" alone. */
function lowerFirst(s: string): string {
  return /^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s;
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
    `Hi, I'm ${ENGINEER.name.split(" ")[0]}. I'm an engineer here in Dubai working on full-stack and AI systems.`,
    `I was reading about ${co} before the show, mostly around ${t.topic}.`,
    `Curious: ${t.questions(co)[0] ?? "what are you focused on this year?"}`,
  ].join(" ");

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

  const shared = sharedPoints(notes);
  const interest = t.interest(co);
  const ideas = t.ideas(co);
  const hiring = tags.has("Hiring now (AI/Full-Stack)");
  const openLine = hiring
    ? `Since you mentioned the team is hiring, I'd be glad to be part of that conversation. I'm based in Dubai and this is exactly the kind of work I want to be doing.`
    : `I'm based in Dubai and would genuinely enjoy working on this with a team like yours, so if ${co} is growing on the engineering side, I'd be glad to talk further.`;

  const body: string[] = [
    greeting,
    "",
    `Thanks for the conversation at the ${co} stand at GITEX. I enjoyed it.${noteText ? ` ${sentence(noteText)}` : ""}`,
  ];
  if (shared.length > 0) body.push("", "What stayed with me:", ...shared.map((p) => `- ${p}`));
  body.push("", interest, "", "A few things I'd explore if I were working on it:", ...ideas.map((i) => `- ${i}`));
  if (tags.has("Needs UAE PDPL/cloud help") && warnings.length > 0) body.push("", `One thing worth checking early: ${warnings[0]}`);
  body.push("", openLine);
  if (tags.has("Asked for CV/portfolio")) {
    body.push(
      ENGINEER.cvUrl
        ? `As you asked, my CV is here: ${ENGINEER.cvUrl}`
        : "As you asked, I've attached a short note, and I'm happy to send my CV as well.",
    );
  }
  if (tags.has("Office visit agreed") && next) body.push(`Looking forward to ${next}, as we discussed.`);
  else if (tags.has("Follow up next week")) body.push("I'll check back next week, as we discussed.");

  body.push("", "Best regards,", ENGINEER.name, "Full-Stack & AI Engineer · Dubai", ENGINEER.portfolioUrl);
  if (ENGINEER.linkedinUrl) body.push(ENGINEER.linkedinUrl);

  const emailSubject = `Following up from GITEX: ${t.topic}`;

  // ---------- WhatsApp ----------
  const wa: string[] = [
    `${first ? `Hi ${first}` : "Hi"}, it's ${ENGINEER.name.split(" ")[0]}. We spoke at the ${co} stand at GITEX. I enjoyed the conversation about ${t.topic}.`,
  ];
  if (shared.length > 0) wa.push(`Still thinking about what you said: ${lowerFirst(shared[0] ?? "")}`);
  wa.push(`One idea I had: ${lowerFirst(ideas[0] ?? "")}`);
  wa.push(
    hiring
      ? "You mentioned the team is hiring. I'm in Dubai and would be glad to be considered."
      : `I'm in Dubai and would be glad to work on this kind of problem, so happy to stay in touch if ${co} is growing the team.`,
  );
  if (tags.has("Asked for CV/portfolio") && ENGINEER.cvUrl) wa.push(`CV: ${ENGINEER.cvUrl}`);
  wa.push(`A bit more about me: ${ENGINEER.portfolioUrl}`);

  return {
    opener,
    questions: t.questions(co),
    snapshot,
    residency,
    orchestration,
    topic: t.topic,
    interest,
    ideas,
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
  const t = TEMPLATES[company.bucket];
  return {
    day3: `${hi}, ${me} again from GITEX. After our chat about ${t.topic} I noted down a few more thoughts for ${company.co}. Happy to share them if useful. More about me here: ${ENGINEER.portfolioUrl}`,
    day10: `${hi}, hope GITEX week wound down well. If ${company.co} is adding people on the engineering side in the new year, I'd be glad to be considered. And if someone else looks after that, I'd appreciate a pointer.`,
  };
}
