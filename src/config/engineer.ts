function pick(value: string | undefined, fallback: string): string {
  if (typeof value === "string" && value.trim() !== "") return value.trim();
  return fallback;
}

// NEXT_PUBLIC_* values must be referenced literally so Next.js can inline them at build time.
export const ENGINEER = {
  name: pick(process.env.NEXT_PUBLIC_ENGINEER_NAME, "Mishab Muhammed NK"),
  title: pick(
    process.env.NEXT_PUBLIC_ENGINEER_TITLE,
    "Full-Stack & AI Systems Engineer · Dubai, UAE · Immediate joiner",
  ),
  portfolioUrl: pick(process.env.NEXT_PUBLIC_PORTFOLIO_URL, "https://mishabmuhammed.in"),
  githubUrl: pick(process.env.NEXT_PUBLIC_GITHUB_URL, "https://github.com/mhdmishab"),
  linkedinUrl: pick(process.env.NEXT_PUBLIC_LINKEDIN_URL, ""),
  cvUrl: pick(process.env.NEXT_PUBLIC_CV_URL, ""),
  email: pick(process.env.NEXT_PUBLIC_ENGINEER_EMAIL, "mishab@mishabmuhammed.in"),
  whatsapp: pick(process.env.NEXT_PUBLIC_ENGINEER_WHATSAPP, "").replace(/\D/g, ""),
} as const;

export const FIRST_NAME = ENGINEER.name.split(" ")[0] ?? ENGINEER.name;

/** The only track-record facts the app may state. Do not add numbers here. */
export const TRACK_RECORD: readonly string[] = [
  "4+ years of hands-on full-stack and enterprise application development: React.js, TypeScript, Next.js, Node.js/Express, SQL Server/PostgreSQL, Docker, AWS deployment, SharePoint Online/SPFx, Microsoft Graph, Power Automate, WhatsApp Business API.",
  "Modernised 36 legacy business processes into one modular enterprise application (React/SPFx, Node.js, SQL Server, SharePoint, Power Automate, AWS); the reusable architecture cut development effort by about 35%.",
  "Built an enterprise insurance management application (React, API integrations, workflow data).",
  "Built a RAG application: React + Node.js/Express + Qdrant vector search + Gemini.",
  "Built this floor copilot for GITEX as live proof of shipping fast.",
];

/** Short forms of the same facts, for WhatsApp. */
export const TRACK_RECORD_SHORT: readonly string[] = [
  "4+ yrs full-stack & enterprise apps (React/Next.js, Node.js, SQL, AWS, SharePoint/SPFx, Power Automate, WhatsApp Business API)",
  "Modernised 36 legacy processes into one modular app (~35% less dev effort)",
  "Built a RAG app (React + Node.js + Qdrant + Gemini)",
];
