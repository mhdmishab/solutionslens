"use client";

import { useSyncExternalStore } from "react";
import {
  allKeys,
  LOCAL_ONLY_KEYS,
  parseJson,
  PREFIX,
  rawSet,
  reloadFromStorage,
  safeGet,
  sanitizeValue,
  setWriteListener,
} from "@/lib/store";

const OUTBOX_KEY = `${PREFIX}outbox`;
const META_KEY = `${PREFIX}syncmeta`;
const PASS_KEY = `${PREFIX}passcode`;
const LAST_KEY = `${PREFIX}lastsync`;

export type SyncStatus = {
  hasPasscode: boolean;
  pending: number;
  lastSync: string;
  syncing: boolean;
  error: string | null;
};

let status: SyncStatus = { hasPasscode: false, pending: 0, lastSync: "", syncing: false, error: null };
const listeners = new Set<() => void>();
const SERVER_STATUS = status;

function setStatus(patch: Partial<SyncStatus>): void {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => status,
    () => SERVER_STATUS,
  );
}

// ---------- local bookkeeping ----------

type Meta = Record<string, string>;

function readMeta(): Meta {
  const v = parseJson(safeGet(META_KEY));
  const out: Meta = {};
  if (typeof v === "object" && v !== null && !Array.isArray(v)) {
    for (const [k, val] of Object.entries(v)) if (typeof val === "string") out[k] = val;
  }
  return out;
}
function writeMeta(m: Meta): void {
  rawSet(META_KEY, JSON.stringify(m));
}
function readOutbox(): string[] {
  const v = parseJson(safeGet(OUTBOX_KEY));
  return Array.isArray(v) ? v.filter((k): k is string => typeof k === "string") : [];
}
function writeOutbox(keys: string[]): void {
  rawSet(OUTBOX_KEY, JSON.stringify(Array.from(new Set(keys))));
  setStatus({ pending: new Set(keys).size });
}

function passcode(): string {
  return safeGet(PASS_KEY) ?? "";
}

function isSyncable(key: string): boolean {
  return key.startsWith(PREFIX) && !LOCAL_ONLY_KEYS.includes(key);
}

// ---------- push ----------

let timer: ReturnType<typeof setTimeout> | null = null;

function markDirty(key: string): void {
  if (!isSyncable(key)) return;
  const meta = readMeta();
  meta[key] = new Date().toISOString();
  writeMeta(meta);
  writeOutbox([...readOutbox(), key]);
  schedule(1500);
}

function schedule(ms: number): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), ms);
}

type Item = { key: string; value: string; updatedAt: string };

export async function flush(): Promise<void> {
  const pass = passcode();
  if (!pass || status.syncing) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) return;
  const keys = readOutbox();
  if (keys.length === 0) return;
  const meta = readMeta();
  const items: Item[] = keys.flatMap((key) => {
    const value = safeGet(key);
    return value === null ? [] : [{ key, value, updatedAt: meta[key] ?? new Date().toISOString() }];
  });
  setStatus({ syncing: true });
  try {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-slens-passcode": pass },
      body: JSON.stringify({ items }),
    });
    if (res.status === 401) throw new Error("Wrong sync passcode.");
    if (res.status === 503) throw new Error("Cloud database is not set up yet (DATABASE_URL).");
    if (!res.ok) throw new Error(`Sync failed (${res.status}).`);
    // Remove only keys that weren't changed again while uploading.
    const after = readMeta();
    const sent = new Set(items.filter((i) => after[i.key] === i.updatedAt).map((i) => i.key));
    writeOutbox(readOutbox().filter((k) => !sent.has(k)));
    const now = new Date().toISOString();
    rawSet(LAST_KEY, now);
    setStatus({ lastSync: now, error: null });
  } catch (e) {
    setStatus({ error: e instanceof Error ? e.message : "Sync failed." });
  } finally {
    setStatus({ syncing: false });
  }
}

// ---------- pull ----------

function isItem(v: unknown): v is Item {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return typeof o.key === "string" && typeof o.value === "string" && typeof o.updatedAt === "string";
}

/** Downloads the cloud copy and keeps whichever version of each key is newer. */
export async function pull(): Promise<{ ok: boolean; message: string }> {
  const pass = passcode();
  if (!pass) return { ok: false, message: "Set the sync passcode first." };
  setStatus({ syncing: true });
  try {
    const res = await fetch("/api/sync", { headers: { "x-slens-passcode": pass }, cache: "no-store" });
    if (res.status === 401) throw new Error("Wrong sync passcode.");
    if (res.status === 503) throw new Error("Cloud database is not set up yet (DATABASE_URL).");
    if (!res.ok) throw new Error(`Restore failed (${res.status}).`);
    const data = (await res.json()) as unknown;
    const items =
      typeof data === "object" && data !== null && Array.isArray((data as { items?: unknown }).items)
        ? ((data as { items: unknown[] }).items.filter(isItem))
        : [];
    const meta = readMeta();
    const pending = new Set(readOutbox());
    let changed = 0;
    for (const it of items) {
      if (!isSyncable(it.key)) continue;
      const localAt = meta[it.key] ?? "";
      if (safeGet(it.key) !== null && (pending.has(it.key) || localAt >= it.updatedAt)) continue;
      const clean = sanitizeValue(it.key, it.value);
      if (clean === null) continue;
      rawSet(it.key, clean);
      meta[it.key] = it.updatedAt;
      changed += 1;
    }
    writeMeta(meta);
    if (changed > 0) reloadFromStorage();
    const now = new Date().toISOString();
    rawSet(LAST_KEY, now);
    setStatus({ lastSync: now, error: null });
    return { ok: true, message: changed > 0 ? `Restored ${changed} item${changed === 1 ? "" : "s"} from the cloud.` : "Already up to date." };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Restore failed.";
    setStatus({ error: message });
    return { ok: false, message };
  } finally {
    setStatus({ syncing: false });
  }
}

// ---------- setup ----------

let started = false;

/** Call once on app start (client only). */
export function initSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  setWriteListener(markDirty);

  // First run: queue everything saved before sync existed.
  const meta = readMeta();
  const outbox = readOutbox();
  let added = false;
  for (const key of allKeys()) {
    if (!isSyncable(key) || meta[key]) continue;
    const rec = parseJson(safeGet(key));
    const at =
      typeof rec === "object" && rec !== null && typeof (rec as { updatedAt?: unknown }).updatedAt === "string"
        ? (rec as { updatedAt: string }).updatedAt
        : "";
    meta[key] = at || new Date().toISOString();
    outbox.push(key);
    added = true;
  }
  if (added) {
    writeMeta(meta);
    writeOutbox(outbox);
  }
  setStatus({ hasPasscode: passcode() !== "", pending: new Set(readOutbox()).size, lastSync: safeGet(LAST_KEY) ?? "" });

  window.addEventListener("online", () => void flush());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush();
  });
  setInterval(() => {
    if (status.pending > 0) void flush();
  }, 30000);

  if (passcode()) void pull().then(() => flush());
}

export async function setPasscode(value: string): Promise<{ ok: boolean; message: string }> {
  rawSet(PASS_KEY, value.trim());
  setStatus({ hasPasscode: value.trim() !== "", error: null });
  if (!value.trim()) return { ok: true, message: "Sync turned off on this device." };
  const r = await pull();
  if (r.ok) await flush();
  return r;
}

export function getPasscode(): string {
  return passcode();
}
