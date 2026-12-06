import { createHash } from "node:crypto";
import { authorized } from "@/lib/auth";
import { parseClientAi, type ClientAi } from "@/lib/clientBrief";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Cheapest current model. Override with GEMINI_MODEL if Google renames it. */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
/** Hard cap on the answer size (the JSON below needs ~400–600 tokens). */
const MAX_OUTPUT_TOKENS = 700;
/** Per server instance: protects the key from runaway use. */
const MAX_CALLS_PER_HOUR = 30;
const CACHE_MS = 24 * 60 * 60 * 1000;

type Input = {
  company: { co: string; focus: string; hq: string; tier: string; bucket: string; hire_signal: string; web: string | null };
  fit: string;
  points: string[];
  notes: string;
  team: { name: string; services: string[]; delivered: string[] };
};

// ---------- tiny in-memory guards (reset when the server instance restarts) ----------
const calls: number[] = [];
const cache = new Map<string, { at: number; ai: ClientAi }>();

function rateLimited(): boolean {
  const now = Date.now();
  while (calls.length > 0 && (calls[0] ?? 0) < now - 3600_000) calls.shift();
  if (calls.length >= MAX_CALLS_PER_HOUR) return true;
  calls.push(now);
  return false;
}

// ---------- input: validate and trim so the prompt stays small ----------
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

function isStr(v: unknown, max = 2000): v is string {
  return typeof v === "string" && v.length <= max;
}
function strList(v: unknown, items: number, chars: number): string[] | null {
  if (!Array.isArray(v) || v.length > 50 || !v.every((x) => typeof x === "string")) return null;
  return (v as string[]).map((x) => cut(x.trim(), chars)).filter(Boolean).slice(0, items);
}

function parseInput(v: unknown): Input | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  const c = o.company;
  const t = o.team;
  if (typeof c !== "object" || c === null || typeof t !== "object" || t === null) return null;
  const cc = c as Record<string, unknown>;
  const tt = t as Record<string, unknown>;
  if (!isStr(cc.co, 200) || !isStr(cc.focus) || !isStr(cc.hq, 200) || !isStr(cc.tier, 5) || !isStr(cc.bucket, 5) || !isStr(cc.hire_signal))
    return null;
  if (!(cc.web === null || isStr(cc.web, 300)) || !isStr(o.fit, 30) || !isStr(o.notes, 10000) || !isStr(tt.name, 100)) return null;
  const points = strList(o.points, 8, 200);
  const services = strList(tt.services, 6, 80);
  const delivered = strList(tt.delivered, 5, 140);
  if (!points || !services || !delivered) return null;
  return {
    company: {
      co: cc.co,
      focus: cut(cc.focus, 200),
      hq: cc.hq,
      tier: cc.tier,
      bucket: cc.bucket,
      hire_signal: cut(cc.hire_signal, 160),
      web: cc.web,
    },
    fit: o.fit,
    points,
    notes: cut(o.notes.trim(), 600),
    team: { name: tt.name, services, delivered },
  };
}

/** Short, structured prompt. Q&A is not requested: it comes from your profile for free. */
function prompt(i: Input): string {
  const lines = [
    `Booth prep at GITEX Dubai. I represent ${i.team.name}, a small dev team. The company below is showing its own product. Goal: understand it and leave them a reason to call us for outsourcing/integration work later, not sell now.`,
    `Company: ${i.company.co} | focus: ${i.company.focus} | HQ: ${i.company.hq} | tier ${i.company.tier} | signal: ${i.company.hire_signal}${i.company.web ? ` | ${i.company.web}` : ""}`,
    `Fit: ${i.fit}`,
  ];
  if (i.points.length > 0) lines.push(`Booth notes: ${i.points.join("; ")}`);
  if (i.notes) lines.push(`Extra notes: ${i.notes}`);
  lines.push(
    `We build: ${i.team.services.join("; ")}. Delivered: ${i.team.delivered.join("; ")}.`,
    `Rules: only state what you know about the company; if unsure write "verify at the booth". Never invent customers, numbers or funding. Short sentences.`,
    `Reply with JSON only: {"about":"2 sentences","product":"2 sentences","customers":"1 sentence","whereWeHelp":["3 items"],"tips":["5 short booth tips"],"askThem":["3 discovery questions"]}`,
  );
  return lines.join("\n");
}

/** Flash-Lite allows MINIMAL thinking; 3.7/3.8 Flash only allow LOW and up. */
function thinkingLevel(model: string): "minimal" | "low" {
  return /flash-lite/.test(model) ? "minimal" : "low";
}

export async function POST(req: Request): Promise<Response> {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: "GEMINI_API_KEY not set" }, { status: 503 });

  let input: Input | null = null;
  try {
    input = parseInput((await req.json()) as unknown);
  } catch {
    input = null;
  }
  if (!input) return Response.json({ error: "bad input" }, { status: 400 });

  const model = (process.env.GEMINI_MODEL ?? "").trim() || DEFAULT_MODEL;
  const text = prompt(input);
  const sig = createHash("sha256").update(`${model}\n${text}`).digest("hex").slice(0, 16);

  // Same prompt seen recently on this instance: answer from cache, no tokens.
  const hit = cache.get(sig);
  if (hit && Date.now() - hit.at < CACHE_MS) return Response.json({ ai: hit.ai, cached: true });

  if (rateLimited()) return Response.json({ error: "Too many AI requests this hour. Using the template brief." }, { status: 429 });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            thinkingConfig: { thinkingLevel: thinkingLevel(model) },
          },
        }),
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      return Response.json({ error: `Gemini error ${res.status}. Check GEMINI_API_KEY / GEMINI_MODEL.` }, { status: 502 });
    }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] };
    const out = (data.candidates?.[0]?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("")
      .replace(/^```(?:json)?\s*|\s*```$/g, "");
    const parsed = JSON.parse(out) as Record<string, unknown>;
    const ai = parseClientAi({ ...parsed, qa: [], generatedAt: new Date().toISOString(), sig });
    if (!ai) return Response.json({ error: "Gemini returned an unexpected format. Try again." }, { status: 502 });
    cache.set(sig, { at: Date.now(), ai });
    if (cache.size > 200) cache.delete(cache.keys().next().value ?? "");
    return Response.json({ ai });
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return Response.json({ error: aborted ? "Gemini timed out. Try again." : "AI request failed." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
