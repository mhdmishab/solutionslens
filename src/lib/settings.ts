/** Editable on the phone (Settings), saved locally and synced to the cloud. */

export type MeProfile = {
  visaStatus: string;
  noticePeriod: string;
  salaryRange: string;
  bookingUrl: string;
};

export type TeamProfile = {
  name: string;
  tagline: string;
  about: string;
  base: string;
  legalEntity: string;
  teamSize: string;
  services: string[];
  stack: string;
  /** Real, delivered work only. */
  delivered: string[];
  /** Solutions you offer (blueprints), clearly not past client projects. */
  offerings: string[];
  engagement: string[];
  rateRange: string;
  discountOffer: string;
  website: string;
  email: string;
  phone: string;
  bookingUrl: string;
};

export type Settings = { me: MeProfile; team: TeamProfile };

export const DEFAULT_SETTINGS: Settings = {
  me: { visaStatus: "", noticePeriod: "Immediate joiner", salaryRange: "", bookingUrl: "" },
  team: {
    name: "Ventora Hub",
    tagline: "Business problems solved fast and securely, with AI and automation",
    about:
      "Ventora Hub is a young product and automation studio. We help businesses fix slow, manual processes quickly, using AI, messaging automation and solid business software, built securely from day one.",
    base: "Delivery team in Bangalore, India · point of contact in Dubai, UAE",
    legalEntity: "",
    teamSize: "",
    services: [
      "WhatsApp Business automation & AI chat agents",
      "Telegram bots and integrations",
      "AI assistants over your documents (RAG)",
      "Workflow, approval & back-office automation",
      "CRM / ERP / API integrations",
      "Web apps, portals & dashboards",
    ],
    stack:
      "React, Next.js, TypeScript, Node.js/Express, PostgreSQL / SQL Server, Docker, AWS, SharePoint / SPFx, Microsoft Graph, Power Automate, WhatsApp Business API, Telegram Bot API, Qdrant, Gemini",
    delivered: [
      "WhatsApp Business automation for businesses: automated replies, order and lead flows",
      "Telegram integrations: bots, alerts and workflow hooks",
      "Business solutions: custom tools that replace manual processes",
      "Our lead modernised 36 legacy business processes into one modular enterprise app, cutting development effort by about 35%",
      "Our lead built an enterprise insurance management app and a RAG assistant (React, Node.js, Qdrant, Gemini)",
    ],
    offerings: [
      "AI customer-support agent on WhatsApp with human handover and audit log",
      "Knowledge assistant over SharePoint / Drive that only shows what each user may see",
      "Approval and back-office workflows that replace email and spreadsheets",
      "Connectors between your product and CRM / ERP (Odoo, Dynamics, Zoho, HubSpot)",
      "Ops alerts and team bots on Telegram or WhatsApp",
      "Internal dashboards and admin portals",
    ],
    engagement: [
      "Free 1-hour scoping call",
      "Fixed-scope pilot (1–2 weeks)",
      "Fixed price per milestone",
      "Dedicated developer(s) per month",
    ],
    rateRange: "",
    discountOffer: "",
    website: "",
    email: "",
    phone: "",
    bookingUrl: "",
  },
};

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function str(v: unknown, fallback: string): string {
  return typeof v === "string" ? v : fallback;
}
function list(v: unknown, fallback: string[]): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : fallback;
}

export function parseSettings(v: unknown): Settings {
  const d = DEFAULT_SETTINGS;
  if (!isObj(v)) return d;
  const me = isObj(v.me) ? v.me : {};
  const t = isObj(v.team) ? v.team : {};
  return {
    me: {
      visaStatus: str(me.visaStatus, d.me.visaStatus),
      noticePeriod: str(me.noticePeriod, d.me.noticePeriod),
      salaryRange: str(me.salaryRange, d.me.salaryRange),
      bookingUrl: str(me.bookingUrl, d.me.bookingUrl),
    },
    team: {
      name: str(t.name, d.team.name),
      tagline: str(t.tagline, d.team.tagline),
      about: str(t.about, d.team.about),
      base: str(t.base, d.team.base),
      legalEntity: str(t.legalEntity, d.team.legalEntity),
      teamSize: str(t.teamSize, d.team.teamSize),
      services: list(t.services, d.team.services),
      stack: str(t.stack, d.team.stack),
      delivered: list(t.delivered, d.team.delivered),
      offerings: list(t.offerings, d.team.offerings),
      engagement: list(t.engagement, d.team.engagement),
      rateRange: str(t.rateRange, d.team.rateRange),
      discountOffer: str(t.discountOffer, d.team.discountOffer),
      website: str(t.website, d.team.website),
      email: str(t.email, d.team.email),
      phone: str(t.phone, d.team.phone),
      bookingUrl: str(t.bookingUrl, d.team.bookingUrl),
    },
  };
}

/** Shows a visible placeholder instead of inventing a value. */
export function orFill(value: string, label: string): string {
  return value.trim() ? value.trim() : `[fill in: ${label}]`;
}

export function hasFill(text: string): boolean {
  return text.includes("[fill in:");
}
