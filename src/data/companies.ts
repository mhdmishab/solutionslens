import raw from "./companies.json";

export type Tier = "1" | "1?" | "2a" | "2b" | "2c";
export type Bucket = "A" | "B" | "C" | "D" | "IH";
export type DayKey = "tue_dec_8_am" | "wed_dec_9_am" | "thu_dec_10" | "fri_dec_11" | "off_floor";
export type Speed = "fast" | "medium" | "slow";
export type Hall = number | "ENS" | null;

export type Company = {
  id: number;
  co: string;
  tier: Tier;
  bucket: Bucket;
  gitex: string;
  day: DayKey;
  hq: string;
  focus: string;
  hire_signal: string;
  speed: Speed;
  pay: string;
  web: string | null;
  /** Derived at load. */
  stand: string | null;
  hall: Hall;
  exhibiting: boolean;
  /** True for companies added on the floor (id >= 1000). */
  custom: boolean;
};

export const TIERS: readonly Tier[] = ["1", "1?", "2a", "2b", "2c"];
export const BUCKETS: readonly Bucket[] = ["A", "B", "C", "D", "IH"];
export const DAY_KEYS: readonly DayKey[] = [
  "tue_dec_8_am",
  "wed_dec_9_am",
  "thu_dec_10",
  "fri_dec_11",
  "off_floor",
];
const SPEEDS: readonly Speed[] = ["fast", "medium", "slow"];

export const DAY_CHIP_LABEL: Record<DayKey, string> = {
  tue_dec_8_am: "Tue 8 · Halls 21–39",
  wed_dec_9_am: "Wed 9 · Halls 11–15",
  thu_dec_10: "Thu 10 · Halls 17–19",
  fri_dec_11: "Fri 11 · Halls 1–9",
  off_floor: "Off-floor · DMs",
};

export const DAY_SHORT: Record<DayKey, string> = {
  tue_dec_8_am: "Tue",
  wed_dec_9_am: "Wed",
  thu_dec_10: "Thu",
  fri_dec_11: "Fri",
  off_floor: "Off-floor",
};

export const BUCKET_LABEL: Record<Bucket, string> = {
  A: "AI agent SaaS",
  B: "Foreign vendor / sovereign",
  C: "M365 / ERP integrator",
  D: "Cyber / RegTech",
  IH: "In-house enterprise AI",
};

export function isTier(v: unknown): v is Tier {
  return typeof v === "string" && (TIERS as readonly string[]).includes(v);
}
export function isBucket(v: unknown): v is Bucket {
  return typeof v === "string" && (BUCKETS as readonly string[]).includes(v);
}
export function isDayKey(v: unknown): v is DayKey {
  return typeof v === "string" && (DAY_KEYS as readonly string[]).includes(v);
}
export function isSpeed(v: unknown): v is Speed {
  return typeof v === "string" && (SPEEDS as readonly string[]).includes(v);
}

const STAND_PATTERN = /^(H\d+-[A-Z0-9.]+|Hall\s*\d+.*)$/i;

/** "DIR (H11-A20)" -> "H11-A20", "PRESS (Hall 9, E20)" -> "Hall 9, E20"; descriptions like "(speaker)" -> null. */
export function parseStand(gitex: string): string | null {
  const m = gitex.match(/\(([^)]*)\)/);
  if (!m || m[1] === undefined) return null;
  const inner = m[1].trim();
  return STAND_PATTERN.test(inner) ? inner : null;
}

export function parseHall(gitex: string, stand: string | null): Hall {
  if (/^ENS\b/i.test(gitex.trim())) return "ENS";
  if (!stand) return null;
  const h = stand.match(/^H(\d+)-/i) ?? stand.match(/^Hall\s*(\d+)/i);
  if (h && h[1] !== undefined) return Number(h[1]);
  return null;
}

export function isExhibiting(gitex: string): boolean {
  return /^(ENS|DIR|PRESS)\b/i.test(gitex.trim());
}

type RawCompany = (typeof raw.companies)[number];

function fromRaw(r: RawCompany): Company {
  if (!isTier(r.tier)) throw new Error(`Bad tier for ${r.co}`);
  if (!isBucket(r.bucket)) throw new Error(`Bad bucket for ${r.co}`);
  if (!isDayKey(r.day)) throw new Error(`Bad day for ${r.co}`);
  if (!isSpeed(r.speed)) throw new Error(`Bad speed for ${r.co}`);
  const stand = parseStand(r.gitex);
  return {
    id: r.id,
    co: r.co,
    tier: r.tier,
    bucket: r.bucket,
    gitex: r.gitex,
    day: r.day,
    hq: r.hq,
    focus: r.focus,
    hire_signal: r.hire_signal,
    speed: r.speed,
    pay: r.pay,
    web: r.web,
    stand,
    hall: parseHall(r.gitex, stand),
    exhibiting: isExhibiting(r.gitex),
    custom: false,
  };
}

export const COMPANIES: readonly Company[] = raw.companies.map(fromRaw);
export const skipList: readonly string[] = raw.skip_list;
export const EVENT_INFO = {
  event: raw.event,
  venue: raw.venue,
  route: raw.route,
} as const;

export type CustomCompanyInput = {
  id: number;
  co: string;
  focus: string;
  bucket: Bucket;
  day: DayKey;
};

/** Companies added on the floor get conservative defaults (unknown HQ, unknown stand). */
export function makeCustomCompany(input: CustomCompanyInput): Company {
  return {
    id: input.id,
    co: input.co,
    tier: "1?",
    bucket: input.bucket,
    gitex: "MET",
    day: input.day,
    hq: "Unknown (confirm at booth)",
    focus: input.focus,
    hire_signal: "Met on the floor",
    speed: "medium",
    pay: "unknown",
    web: null,
    stand: null,
    hall: null,
    exhibiting: true,
    custom: true,
  };
}

export function findCompany(id: number, custom: readonly Company[]): Company | undefined {
  return COMPANIES.find((c) => c.id === id) ?? custom.find((c) => c.id === id);
}
