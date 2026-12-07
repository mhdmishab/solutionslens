import type { DayKey } from "@/data/companies";

/**
 * Open roles that match Mishab's profile, found on Naukri Gulf, Indeed,
 * company career sites and LinkedIn mirrors. Checked on 7 Dec 2026;
 * "recent" means posted on or after 12 Nov 2026 (25-day window).
 */
export type HiringCategory = "recent" | "not-exhibiting" | "older" | "ruled-out";

export const HIRING_CATEGORY_LABEL: Record<HiringCategory, string> = {
  recent: "Hiring now · at GITEX",
  "not-exhibiting": "Hiring now · not at GITEX",
  older: "Older posts, still open",
  "ruled-out": "Checked and ruled out",
};

export const HIRING_CATEGORY_NOTE: Record<HiringCategory, string> = {
  recent: "Posted in the last 25 days. Ask about these roles at the stand.",
  "not-exhibiting": "Strong match, but they aren't exhibiting. Apply online.",
  older: "First posted before 12 Nov but still listed. Mention at the stand.",
  "ruled-out": "Closed, or the requirements don't fit.",
};

export type Fit = "strong" | "good" | "stretch";
export const FIT_TEXT: Record<Fit, string> = { strong: "Strong fit", good: "Good fit", stretch: "Stretch" };

export type HiringRole = {
  title: string;
  posted: string;
  location: string;
  experience: string;
  requirements: string[];
  source: string;
  url?: string;
};

export type HiringEntry = {
  key: string;
  priority: number;
  category: HiringCategory;
  employer: string;
  /** Exhibitor in companies.json to open from here (the stand you walk to). */
  companyId?: number;
  stand?: string;
  day?: DayKey;
  /** Who to look for when the employer isn't the exhibitor itself. */
  via?: string;
  summary: string;
  fit: Fit;
  gap?: string;
  ask: string;
  roles: HiringRole[];
};

export const HIRING: readonly HiringEntry[] = [
  {
    key: "maaloomatia",
    priority: 1,
    category: "recent",
    employer: "Maaloomatia Arabian Gulf Trading (Midis Group)",
    companyId: 100,
    stand: "H17-C30",
    day: "thu_dec_10",
    via: "MDS Solutions (sister company, IBM Platinum Partner)",
    summary:
      "Midis Group company in the UAE. Its sister MDS Solutions exhibits at H17-C30. Two engineering roles were re-listed on the Midis careers site on 29 Nov.",
    fit: "strong",
    ask: "Ask the MDS team who handles hiring for the Maaloomatia n8n and backend roles.",
    roles: [
      {
        title: "n8n Developer",
        posted: "First 2 Oct · re-listed 29 Nov",
        location: "UAE",
        experience: "Not stated",
        requirements: [
          "Build and maintain n8n workflows, custom nodes in JavaScript/TypeScript",
          "Integrate systems over REST, GraphQL, webhooks, OAuth2 and JSON",
          "Generative-AI automations with OpenAI, Azure OpenAI, Gemini or HuggingFace",
          "MySQL, PostgreSQL or MongoDB",
          "Docker on AWS, GCP or Azure; monitoring and error handling",
          "Python a bonus; Make or Zapier also relevant",
        ],
        source: "Midis Group careers (job 732831022)",
        url: "https://careers.midisgroup.com",
      },
      {
        title: "Backend Developer",
        posted: "First 2 Oct · re-listed 29 Nov",
        location: "UAE",
        experience: "2+ years",
        requirements: [
          "Node.js and NestJS backends",
          "REST API design",
          "SQL databases",
          "Integration with React frontends",
        ],
        source: "Midis Group careers (job 732834722)",
        url: "https://careers.midisgroup.com",
      },
    ],
  },
  {
    key: "arabic-ai",
    priority: 2,
    category: "recent",
    employer: "Arabic.AI (Tarjama)",
    companyId: 3,
    stand: "H13-3",
    day: "wed_dec_9_am",
    summary: "Arabic-first enterprise AI company with its own Arabic LLMs, working across MENA.",
    fit: "good",
    gap: "Asks for 7+ years against your 4+. Arabic is a plus, not required.",
    ask: "Ask whether the Forward Deployed roles could take someone with 4+ years of hands-on RAG and agent work.",
    roles: [
      {
        title: "Forward Deployed Engineer – AI",
        posted: "19 Nov",
        location: "Remote from Riyadh · on-site/hybrid across MENA, client travel",
        experience: "7+ years",
        requirements: [
          "LLM APIs, production RAG and agent systems",
          "Vector databases",
          "AI evaluation",
          "Python and/or TypeScript",
        ],
        source: "Company job post",
      },
      {
        title: "Forward Deployed Software Engineer",
        posted: "19 Nov",
        location: "Remote from Riyadh · on-site/hybrid across MENA, client travel",
        experience: "7+ years",
        requirements: [
          "Python and/or TypeScript, APIs and microservices",
          "Data pipelines",
          "Docker/Kubernetes and CI/CD",
          "One major cloud",
        ],
        source: "Company job post",
      },
    ],
  },
  {
    key: "inception42",
    priority: 3,
    category: "recent",
    employer: "Inception42 (G42 group)",
    companyId: 42,
    stand: "H15-C10",
    day: "wed_dec_9_am",
    via: "Core42 (G42 group company)",
    summary: "G42's AI product company in Abu Dhabi, building enterprise AI applications.",
    fit: "good",
    gap: "The backend is Python (FastAPI/Flask), not Node.",
    ask: "Ask the Core42 team who handles Inception42's full-stack hiring.",
    roles: [
      {
        title: "Senior Engineer – Full Stack",
        posted: "About mid-Nov (\"20 days ago\")",
        location: "Abu Dhabi",
        experience: "5+ years",
        requirements: [
          "JavaScript/TypeScript with React, Angular or Vue",
          "Python backend with FastAPI or Flask",
          "SQL, testing, CI/CD",
          "Containers and cloud",
        ],
        source: "Job board listing",
      },
    ],
  },
  {
    key: "dp-world",
    priority: 4,
    category: "recent",
    employer: "DP World",
    companyId: 46,
    stand: "H21-A10",
    day: "tue_dec_8_am",
    via: "Dubai Government pavilion",
    summary: "Global ports and logistics group. The role is for its AI & Innovation Lab, posted by a confidential agency.",
    fit: "stretch",
    gap: "Requires strong Python, GCC experience and Arabic; asks for 6+ years.",
    ask: "Ask whether the AI & Innovation Lab would bring in a contractor without Arabic.",
    roles: [
      {
        title: "Forward Deployed Engineer (Agentic AI)",
        posted: "23 Nov",
        location: "Dubai · 12-month extendable contract · AED 17,000–23,000/month",
        experience: "6+ years",
        requirements: [
          "RAG and agent systems for port, logistics and trade operations",
          "Strong Python",
          "GCC experience and Arabic (must)",
        ],
        source: "Naukri Gulf (confidential agency)",
      },
    ],
  },
  {
    key: "appliedai",
    priority: 5,
    category: "not-exhibiting",
    employer: "AppliedAI (Opus)",
    summary: "Abu Dhabi AI company (Opus). Not exhibiting at GITEX.",
    fit: "strong",
    gap: "Bilingual English/Arabic preferred, not required.",
    ask: "Apply online today. Visa sponsorship is offered.",
    roles: [
      {
        title: "AI Full Stack Engineer",
        posted: "18 Nov",
        location: "Abu Dhabi · visa sponsorship",
        experience: "3+ years",
        requirements: [
          "Full-stack delivery with client contact",
          "React/Next.js and TypeScript",
          "Python",
          "LLM systems and building AI agents",
        ],
        source: "LinkedIn",
        url: "https://ae.linkedin.com/jobs/view/full-stack-engineer-at-appliedai-4491812742",
      },
    ],
  },
  {
    key: "adg",
    priority: 6,
    category: "older",
    employer: "ADG",
    companyId: 103,
    stand: "H17-C10",
    day: "thu_dec_10",
    summary: "UAE technology company exhibiting in Hall 17.",
    fit: "strong",
    ask: "Mention the full-stack role and your Claude Code / AI-feature work.",
    roles: [
      {
        title: "Full Stack Software Engineer",
        posted: "16 Oct (LinkedIn)",
        location: "UAE",
        experience: "Not stated",
        requirements: ["Full-stack web development", "Uses AI coding tools such as Claude Code", "Builds AI-powered features"],
        source: "LinkedIn",
      },
    ],
  },
  {
    key: "bbi",
    priority: 7,
    category: "older",
    employer: "BBI",
    companyId: 104,
    stand: "H13-C40",
    day: "wed_dec_9_am",
    summary: "UAE IT services company exhibiting in Hall 13.",
    fit: "stretch",
    gap: "Angular-heavy and asks for 5–9 years.",
    ask: "Ask whether they also take React/Next.js contractors.",
    roles: [
      {
        title: "Front-End Engineer / Full Stack (contract)",
        posted: "6 Oct",
        location: "UAE · onsite contract",
        experience: "5–9 years",
        requirements: ["Angular", "Front-end and full-stack delivery"],
        source: "Job board listing",
      },
    ],
  },
  {
    key: "ruled-out",
    priority: 99,
    category: "ruled-out",
    employer: "Others checked",
    summary:
      "Telnyx (UAE FDE posted 11 Sep, now gone) · Network International (AI FDE closed) · Omnix (Mendix role closed) · Salesforce (Lead AI FDE, 10 Nov, 6+ yrs and business Arabic) · Systems Limited (Senior AI Engineer, undated, 6+ yrs ML) · Microsoft, Oracle, Google, AWS, Cisco, IBM, Snowflake, UiPath, ServiceNow, Freshworks, Zoho, Nutanix, Commvault, OpenText and security vendors (presales/sales only in Dubai). No matching role found at the other exhibitors.",
    fit: "stretch",
    ask: "No action. LinkedIn wasn't searchable directly, so check it for the smaller UAE exhibitors.",
    roles: [],
  },
];

export const HIRING_BY_COMPANY: ReadonlyMap<number, HiringEntry> = new Map(
  HIRING.filter((h) => h.companyId !== undefined && h.category !== "ruled-out").map((h) => [h.companyId as number, h]),
);

export const HIRING_CHECKED_ON = "7 Dec 2026";
