import { ENGINEER, FIRST_NAME } from "@/config/engineer";
import type { Bucket, Company, Tier } from "@/data/companies";
import { fitOf, type Fit } from "@/data/tracks";
import { sharedPoints, type BriefNotes } from "@/lib/brief";
import { firstName, formatNextStep } from "@/lib/format";
import { orFill, type TeamProfile } from "@/lib/settings";
import type { Contact, Tag } from "@/lib/types";

export type QA = { q: string; a: string };

/** Shape returned by /api/analyze (Gemini). */
export type ClientAi = {
  about: string;
  product: string;
  customers: string;
  whereWeHelp: string[];
  tips: string[];
  askThem: string[];
  /** Empty from the AI: the Q&A always comes from your team profile (no tokens). */
  qa: QA[];
  generatedAt: string;
  /** Fingerprint of the inputs; same inputs = no new AI call. */
  sig: string;
};

export type ClientBrief = {
  about: string;
  product: string;
  customers: string;
  stage: string;
  whereWeHelp: string[];
  tips: string[];
  askThem: string[];
  qa: QA[];
  emailSubject: string;
  emailBody: string;
  whatsappMessage: string;
  followUps: { day3: string; day10: string };
  source: "template" | "ai";
};

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function strList(v: unknown, max: number): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "").slice(0, max) : [];
}

export function parseClientAi(v: unknown): ClientAi | null {
  if (!isObj(v)) return null;
  const qa = Array.isArray(v.qa)
    ? v.qa.flatMap((x) => (isObj(x) && typeof x.q === "string" && typeof x.a === "string" ? [{ q: x.q, a: x.a }] : [])).slice(0, 5)
    : [];
  const out: ClientAi = {
    about: typeof v.about === "string" ? v.about : "",
    product: typeof v.product === "string" ? v.product : "",
    customers: typeof v.customers === "string" ? v.customers : "",
    whereWeHelp: strList(v.whereWeHelp, 5),
    tips: strList(v.tips, 5),
    askThem: strList(v.askThem, 3),
    qa,
    generatedAt: typeof v.generatedAt === "string" ? v.generatedAt : new Date().toISOString(),
    sig: typeof v.sig === "string" ? v.sig : "",
  };
  return out.about && out.tips.length > 0 ? out : null;
}

export function readClientAi(json: string): ClientAi | null {
  if (!json) return null;
  try {
    return parseClientAi(JSON.parse(json) as unknown);
  } catch {
    return null;
  }
}

const STAGE: Record<Tier, string> = {
  "1": "UAE startup / scale-up: founders decide fast",
  "1?": "Foreign startup: ask whether a UAE entity or team is planned",
  "2a": "IT services / integrator with Dubai delivery",
  "2b": "Dubai enterprise with an in-house tech team",
  "2c": "Multinational regional office",
};

const CUSTOMERS: Record<Bucket, string> = {
  A: "Businesses that want AI agents or automation on their customer channels (WhatsApp, web chat, voice, CRM).",
  B: "Enterprises and governments that need cloud / AI infrastructure with clear data-residency answers.",
  C: "Companies running Microsoft 365, Dynamics, Odoo or SAP that need implementation and integrations.",
  D: "Security, risk and IT teams that need monitoring, identity and audit evidence.",
  IH: "Its own business units: internal teams adopting automation and AI.",
};

const HELP: Record<Bucket, string[]> = {
  A: [
    "WhatsApp / Telegram channel integrations their customers ask for",
    "CRM and webhook connectors around their product",
    "Custom deployments and onboarding work for UAE customers",
  ],
  B: [
    "Customer-specific integrations and data pipelines",
    "Regional implementation for UAE customers",
    "Proof-of-concept builds for their sales team",
  ],
  C: [
    "Overflow on Power Platform / SharePoint / ERP projects",
    "API connectors between client systems",
    "White-label development under their brand",
  ],
  D: [
    "Integrations with customers' SIEM / identity stacks",
    "Internal dashboards and reporting tools",
    "Automation of manual security workflows",
  ],
  IH: [
    "Internal tools and dashboards their team has no time to build",
    "Workflow automation and approvals",
    "Messaging bots for operations and customers",
  ],
};

const THIRD_QUESTION: Record<Bucket, string> = {
  A: "Which channels do your customers use most — WhatsApp, web chat or voice?",
  B: "Do you work with implementation partners in the region?",
  C: "Which ERP / Microsoft 365 integrations do clients request most?",
  D: "Do customers need help connecting your product to their SIEM or identity stack?",
  IH: "Which internal tools does your team wish it had time to build?",
};

function tipsFor(fit: Fit, bucket: Bucket, team: string): string[] {
  const bucketTip =
    bucket === "A"
      ? "Ask which channels their customers use. WhatsApp automation is your strongest proof, so bring it up there."
      : bucket === "C"
        ? "Ask which M365 / ERP integrations their customers keep requesting: that's overflow work you can take."
        : "Listen for anything their customers need that the product doesn't do yet.";
  const intro = `Introduce ${team} in 20 seconds, and only after you understand the product.`;
  const offer = "Offer something small and concrete: a free 1-hour scoping call or a 1–2 week pilot.";
  const who = "Get the founder's, CTO's or partnerships manager's name and permission to follow up, not just a booth rep's card.";
  switch (fit) {
    case "both-client":
      return ["Let them demo first and ask who their first UAE customers are.", "Ask what customers request that isn't built yet: that's your opening.", intro, offer, who];
    case "both-job":
      return [
        "Job first: pitch yourself. Raise the team only if they say they aren't hiring.",
        bucketTip,
        `If they aren't hiring: "We also take overflow and white-label work." Then ${intro.charAt(0).toLowerCase()}${intro.slice(1)}`,
        offer,
        who,
      ];
    case "partner":
      return [
        "They won't outsource to you directly. Ask how partners get certified and receive referrals.",
        "Ask for the partner / channel manager's contact, not the sales rep's.",
        "Ask which regional partners they work with today and what gaps they see.",
        `Position ${team} as a small, fast implementation partner for their product.`,
        "Follow up with a short note on which of their customer use-cases you could implement.",
      ];
    case "competitor":
      return [
        `They sell the same service as ${team}. Don't mention the team here.`,
        "Pitch yourself for a role only.",
        "Learn how they price and package services: useful market knowledge.",
        "Be friendly: they may subcontract later, but never lead with it.",
        "Keep notes on their stack and customers for your team.",
      ];
    default:
      return [
        "Low chance as a client: they buy through procurement and vendor registration.",
        "Treat this as a job conversation; switch to the Job tab.",
        "If they do mention outside vendors, ask how vendor registration works and who owns it.",
        intro,
        "Ask for the procurement or vendor-management contact only if they offer it.",
      ];
  }
}

function qaFor(team: TeamProfile): QA[] {
  const delivered = team.delivered.slice(0, 3).join("; ");
  const engage = team.engagement.slice(0, 3).join(", ");
  return [
    {
      q: `Who are you, and what is ${team.name}?`,
      a: `I'm ${FIRST_NAME}, based in Dubai, and I represent ${team.name}. ${sentenceOf(team.tagline)} ${sentenceOf(team.base)} Team size: ${orFill(team.teamSize, "team size")}. Registered as ${orFill(team.legalEntity, "legal entity & country")}.`,
    },
    { q: "What have you built?", a: delivered ? `${delivered}.` : "[fill in: 2–3 real projects]" },
    {
      q: "What do you charge?",
      a: `It depends on scope: typically ${orFill(team.rateRange, "rate range")}, or a fixed price per milestone. Send me one backlog item and we'll quote it within 48 hours.${team.discountOffer.trim() ? ` For GITEX contacts: ${team.discountOffer.trim()}.` : ""}`,
    },
    {
      q: "How do you handle IP, NDA and data security?",
      a: "We sign your NDA before we see anything, IP transfers to you on payment, and we work with least-privilege access inside your environment. For UAE personal data we keep it in your UAE cloud region.",
    },
    {
      q: "How would working together look?",
      a: `India is 1.5 hours ahead of Dubai, so we overlap your whole working day. I'm your point of contact here and you get a weekly demo. Ways to start: ${engage || "a short pilot"}.`,
    },
  ];
}

/** Ends a fragment with a full stop, keeping its capitalisation. */
function sentenceOf(text: string): string {
  const t = text.trim();
  if (!t) return "";
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function hasTag(tags: readonly Tag[], t: Tag): boolean {
  return tags.includes(t);
}

function teamContactLines(team: TeamProfile): string[] {
  const out: string[] = [];
  if (team.website.trim()) out.push(`Web: ${team.website.trim()}`);
  out.push(`Email: ${team.email.trim() || ENGINEER.email}`);
  if (team.phone.trim()) out.push(`Phone / WhatsApp: ${team.phone.trim()}`);
  if (team.bookingUrl.trim()) out.push(`Book a call: ${team.bookingUrl.trim()}`);
  return out;
}

function firstNamed(contacts: readonly Contact[]): string {
  const c = contacts.find((x) => x.name.trim() !== "");
  return c ? firstName(c.name) : "";
}

export function getClientBrief(
  company: Company,
  notes: BriefNotes,
  team: TeamProfile,
  ai: ClientAi | null,
): ClientBrief {
  const fit = fitOf(company);
  const co = company.co;
  const verify = /verify/i.test(company.focus);
  const product = verify
    ? `Not clear from our list ("${company.focus}"). Ask them to demo it, then add key points.`
    : `${company.focus}.`;
  const stage = STAGE[company.tier];
  const about = `${co} (HQ: ${company.hq}). ${stage}. Signal: ${company.hire_signal}.`;

  const first = firstNamed(notes.contacts);
  const shared = sharedPoints(notes);
  const tags = notes.tags;
  const next = formatNextStep(notes.nextStep);
  const services = team.services.slice(0, 3);

  // ---------- email ----------
  const body: string[] = [first ? `Hi ${first},` : "Hello,", ""];
  body.push(
    `Thank you for showing me ${co} at GITEX Global 2026.${verify ? "" : ` What you're building stood out: ${sentenceOf(company.focus)}`}`,
  );
  if (shared.length > 0) body.push("", "What I took away:", ...shared.map((p) => `- ${p}`));
  body.push(
    "",
    `A quick introduction: I represent ${team.name}. ${sentenceOf(team.tagline)} What we build: ${services.join("; ")}. Our delivery team is in Bangalore (1.5 hours ahead of Dubai), and I'm your point of contact here in Dubai.`,
  );
  const extra: string[] = [];
  if (hasTag(tags, "Has outsourcing backlog"))
    extra.push("You mentioned some backlog items. If you share one, we'll send a scoped quote within 48 hours.");
  if (hasTag(tags, "Needs local implementation partner"))
    extra.push("On your need for a local implementation partner: we can handle setup and integrations for your UAE customers, with me on the ground in Dubai.");
  if (hasTag(tags, "Partner programme")) extra.push("I'd also like to learn how your partner programme works and how partners receive referrals.");
  if (extra.length > 0) body.push("", ...extra);
  body.push(
    "",
    `Whenever a project, integration request or backlog item comes up that your team doesn't have bandwidth for, we'd be glad to help. A good first step is a free 1-hour scoping call${team.bookingUrl.trim() ? ` (${team.bookingUrl.trim()})` : ""}.`,
  );
  if (team.discountOffer.trim()) body.push(`For GITEX contacts: ${team.discountOffer.trim()}.`);
  if (hasTag(tags, "Wants a call"))
    body.push(`As discussed, could we schedule a short call${next ? ` (you suggested ${next})` : " this week or the week of 14–18 December"}?`);
  body.push(
    "",
    hasTag(tags, "Asked for team profile") ? "As promised, our one-page team profile is attached." : "I've attached our one-page team profile.",
    "",
    "Best regards,",
    ENGINEER.name,
    `${team.name} · Dubai, UAE`,
    ...teamContactLines(team),
  );

  // ---------- WhatsApp ----------
  const wa: string[] = [`${first ? `Hi ${first}` : "Hi"}, it's ${FIRST_NAME}. We met at the ${co} stand at GITEX.`];
  if (shared.length > 0) wa.push(`Noted: ${shared.slice(0, 2).join("; ")}.`);
  wa.push(
    `I represent ${team.name}. What we build: ${services.slice(0, 2).join("; ")}. Delivery team in Bangalore, me in Dubai.`,
    "If any project or integration comes up that your team doesn't have bandwidth for, just call me. Happy to start with a free 1-hour scoping call.",
  );
  if (team.discountOffer.trim()) wa.push(`GITEX offer: ${team.discountOffer.trim()}.`);
  wa.push("Our one-page profile is attached.");

  const followUps = {
    day3: `${first ? `Hi ${first}` : "Hi"}, ${FIRST_NAME} from ${team.name} again (we met at GITEX). Did you get a chance to look at our profile? If there's one backlog item or integration on your list, send it over and we'll quote it within 48 hours.`,
    day10: `${first ? `Hi ${first}` : "Hi"}, a quick check-in from ${FIRST_NAME} (${team.name}). No pressure: whenever ${co} needs extra hands for a project or integration, I'm one message away. Would a 15-minute call next week be useful?`,
  };

  const template = {
    about,
    product,
    customers: CUSTOMERS[company.bucket],
    whereWeHelp: HELP[company.bucket],
    tips: tipsFor(fit, company.bucket, team.name),
    askThem: [
      "When a customer buys, who handles setup and integrations: your team, partners or the customer?",
      "What do UAE customers ask for that isn't on your roadmap yet?",
      THIRD_QUESTION[company.bucket],
    ],
    qa: qaFor(team),
  };

  const useAi = ai !== null;
  return {
    about: useAi && ai.about ? ai.about : template.about,
    product: useAi && ai.product ? ai.product : template.product,
    customers: useAi && ai.customers ? ai.customers : template.customers,
    stage,
    whereWeHelp: useAi && ai.whereWeHelp.length > 0 ? ai.whereWeHelp : template.whereWeHelp,
    tips: useAi && ai.tips.length >= 5 ? ai.tips : template.tips,
    askThem: useAi && ai.askThem.length >= 3 ? ai.askThem : template.askThem,
    qa: useAi && ai.qa.length >= 5 ? ai.qa : template.qa,
    emailSubject: `Great meeting you at GITEX: ${co} × ${team.name}`,
    emailBody: body.join("\n"),
    whatsappMessage: wa.join("\n"),
    followUps,
    source: useAi ? "ai" : "template",
  };
}
