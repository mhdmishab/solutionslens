import { COMPANIES, DAY_KEYS, type Company, type DayKey, type Speed, type Tier } from "@/data/companies";
import { fitOf } from "@/data/tracks";
import { HIRING_BY_COMPANY } from "@/data/hiring";

export type ScoreLine = { label: string; points: number };
export type Score = { score: number; breakdown: ScoreLine[] };

export const TIER_POINTS: Record<Tier, number> = { "1": 35, "2a": 28, "1?": 15, "2b": 12, "2c": 8 };
export const SPEED_POINTS: Record<Speed, number> = { fast: 25, medium: 12, slow: 0 };
export const FIT_KEYWORDS: readonly string[] = [
  "RAG",
  "agent",
  "WhatsApp",
  "Power Platform",
  "SharePoint",
  "Microsoft",
  "M365",
  "Series A",
  "raise",
  "new HQ",
  "FedAI",
];

export function fitKeyword(c: Company): string | null {
  const hay = `${c.focus} ${c.hire_signal}`.toLowerCase();
  return FIT_KEYWORDS.find((k) => hay.includes(k.toLowerCase())) ?? null;
}

export function scoreCompany(c: Company): Score {
  const kw = fitKeyword(c);
  const breakdown: ScoreLine[] = [
    { label: `Tier ${c.tier}`, points: TIER_POINTS[c.tier] },
    { label: `Hiring speed: ${c.speed}`, points: SPEED_POINTS[c.speed] },
    { label: kw ? `Stack fit ("${kw}")` : "Stack fit: no keyword match", points: kw ? 20 : 0 },
    {
      label: c.exhibiting ? "Exhibiting confirmed" : "Not confirmed exhibiting",
      points: c.exhibiting ? 10 : 0,
    },
    { label: c.stand ? `Stand known (${c.stand})` : "Stand unknown", points: c.stand ? 10 : 0 },
  ];
  const hiring = HIRING_BY_COMPANY.get(c.id);
  if (hiring) {
    const pts = hiring.category === "recent" ? 60 : 30;
    breakdown.push({ label: hiring.category === "recent" ? "Hiring now: matching role posted in the last 25 days" : "Matching role still open", points: pts });
  }
  if (fitOf(c) === "competitor") breakdown.push({ label: "Competitor of Ventora Hub", points: -30 });
  return { score: Math.max(0, breakdown.reduce((s, l) => s + l.points, 0)), breakdown };
}

export type Ranked = {
  company: Company;
  score: number;
  breakdown: ScoreLine[];
  /** 1-based score rank within the day's list. */
  rank: number;
  /** Set when the company was pulled forward from a later day. */
  pulledFrom: DayKey | null;
};

export function compareRanked(a: Ranked, b: Ranked): number {
  if (b.score !== a.score) return b.score - a.score;
  const tp = TIER_POINTS[b.company.tier] - TIER_POINTS[a.company.tier];
  if (tp !== 0) return tp;
  return a.company.id - b.company.id;
}

function toRanked(c: Company, pulledFrom: DayKey | null): Ranked {
  const s = scoreCompany(c);
  return { company: c, score: s.score, breakdown: s.breakdown, rank: 0, pulledFrom };
}

/** Day that may lend companies to a day with fewer than 10. */
const FILL_FROM: Partial<Record<DayKey, DayKey>> = {
  tue_dec_8_am: "wed_dec_9_am",
  wed_dec_9_am: "thu_dec_10",
};

export type DayPlan = { top: Ranked[]; all: Ranked[] };
export const TOP_N = 10;

/**
 * Top 10 per day. Short days are filled from the next day (Tue <- Wed, Wed <- Thu).
 * A pulled-forward company still appears on its own day, so its status shows there too.
 */
export function buildDayPlans(companies: readonly Company[] = COMPANIES): Record<DayKey, DayPlan> {
  const plans = {} as Record<DayKey, DayPlan>;

  for (const day of DAY_KEYS) {
    const own = companies
      .filter((c) => c.day === day && !c.custom)
      .map((c) => toRanked(c, null))
      .sort(compareRanked);
    const top = own.slice(0, TOP_N);
    const src = FILL_FROM[day];
    if (top.length < TOP_N && src) {
      const lenders = companies
        .filter((c) => c.day === src && !c.custom)
        .map((c) => toRanked(c, src))
        .sort(compareRanked)
        .slice(0, TOP_N - top.length);
      top.push(...lenders);
    }
    top.sort(compareRanked);
    top.forEach((r, i) => {
      r.rank = i + 1;
    });
    const topIds = new Set(top.map((r) => r.company.id));
    const rest = own.filter((r) => !topIds.has(r.company.id));
    rest.forEach((r, i) => {
      r.rank = top.length + i + 1;
    });
    plans[day] = { top, all: [...top, ...rest] };
  }
  return plans;
}

export type Zone = { key: number; label: string };

export function zoneOf(c: Company): Zone {
  if (c.hall === "ENS") return { key: 0, label: "Expand North Star (ENS)" };
  if (typeof c.hall === "number") return { key: c.hall, label: `Hall ${c.hall}` };
  if (!c.exhibiting) return { key: 9999, label: "Not exhibiting: LinkedIn / email" };
  return { key: 999, label: "Stand unknown: check GITEX app" };
}

/** ENS first, then halls ascending, unknown stands last; score order inside a zone. */
export function walkingOrder(list: readonly Ranked[]): Ranked[] {
  return [...list].sort((a, b) => {
    const za = zoneOf(a.company).key;
    const zb = zoneOf(b.company).key;
    if (za !== zb) return za - zb;
    return a.rank - b.rank;
  });
}
