import { skipList } from "@/data/companies";

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function firstWord(s: string): string {
  return s.split(/[\s/,-]+/)[0] ?? "";
}

/**
 * Returns the matching skip-list entry, or null.
 * Match = case-insensitive substring either way, or the same first word
 * ("Huawei Cloud" matches "Huawei").
 */
export function matchSkip(query: string, list: readonly string[] = skipList): string | null {
  const q = norm(query);
  if (q.length < 2) return null;
  const qFirst = firstWord(q);
  for (const entry of list) {
    const e = norm(entry);
    if (!e) continue;
    if (q.length >= 3 && e.includes(q)) return entry;
    if (q.includes(e)) return entry;
    const eFirst = firstWord(e);
    if (qFirst.length >= 3 && qFirst === eFirst) return entry;
  }
  return null;
}
