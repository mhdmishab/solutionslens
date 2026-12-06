import { neon } from "@neondatabase/serverless";
import { authorized } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LOCAL_ONLY = ["slens:v1:outbox", "slens:v1:syncmeta", "slens:v1:passcode", "slens:v1:lastsync"];
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const MAX_ITEMS = 500;
const MAX_VALUE = 200_000;

type Item = { key: string; value: string; updatedAt: string };

let tableReady = false;

function db() {
  const url = process.env.DATABASE_URL;
  return url ? neon(url) : null;
}

async function ensureTable(sql: NonNullable<ReturnType<typeof db>>): Promise<void> {
  if (tableReady) return;
  await sql`CREATE TABLE IF NOT EXISTS slens_kv (
    key text PRIMARY KEY,
    value text NOT NULL,
    updated_at text NOT NULL
  )`;
  tableReady = true;
}

function isItem(v: unknown): v is Item {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.key === "string" &&
    o.key.startsWith("slens:v1:") &&
    o.key.length <= 100 &&
    !LOCAL_ONLY.includes(o.key) &&
    typeof o.value === "string" &&
    o.value.length <= MAX_VALUE &&
    typeof o.updatedAt === "string" &&
    ISO.test(o.updatedAt)
  );
}

export async function GET(req: Request): Promise<Response> {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const sql = db();
  if (!sql) return Response.json({ error: "DATABASE_URL not set" }, { status: 503 });
  try {
    await ensureTable(sql);
    const rows = await sql`SELECT key, value, updated_at FROM slens_kv`;
    const items: Item[] = rows.flatMap((r) =>
      typeof r.key === "string" && typeof r.value === "string" && typeof r.updated_at === "string"
        ? [{ key: r.key, value: r.value, updatedAt: r.updated_at }]
        : [],
    );
    return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "database error" }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const sql = db();
  if (!sql) return Response.json({ error: "DATABASE_URL not set" }, { status: 503 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const raw = typeof body === "object" && body !== null ? (body as { items?: unknown }).items : undefined;
  if (!Array.isArray(raw) || raw.length > MAX_ITEMS) return Response.json({ error: "bad items" }, { status: 400 });
  const items = raw.filter(isItem);
  try {
    await ensureTable(sql);
    for (const it of items) {
      // Newer write wins (ISO timestamps compare correctly as text).
      await sql`INSERT INTO slens_kv (key, value, updated_at)
        VALUES (${it.key}, ${it.value}, ${it.updatedAt})
        ON CONFLICT (key) DO UPDATE
          SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at
          WHERE slens_kv.updated_at < EXCLUDED.updated_at`;
    }
    return Response.json({ saved: items.length });
  } catch {
    return Response.json({ error: "database error" }, { status: 500 });
  }
}
