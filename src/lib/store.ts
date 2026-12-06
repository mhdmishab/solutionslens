"use client";

import { useSyncExternalStore } from "react";
import {
  isBucket,
  isDayKey,
  makeCustomCompany,
  type Bucket,
  type Company,
  type DayKey,
} from "@/data/companies";
import type { Track } from "@/data/tracks";
import { defaultDay } from "@/lib/format";
import { DEFAULT_SETTINGS, parseSettings, type Settings } from "@/lib/settings";
import {
  emptyRecord,
  isChannel,
  isStatus,
  isTag,
  MAX_CONTACTS,
  type CompanyRecord,
  type Contact,
  type SentLog,
} from "@/lib/types";

export const PREFIX = "slens:v1:";
/** Job records keep their Phase 1 key, so existing data stays where it is. */
export const recordKey = (id: number, track: Track): string =>
  track === "job" ? `${PREFIX}company:${id}` : `${PREFIX}client:${id}`;
export const companyKey = (id: number): string => recordKey(id, "job");
export const CUSTOM_KEY = `${PREFIX}custom`;
export const PRESENTER_KEY = `${PREFIX}presenter`;
export const TRACKPREF_KEY = `${PREFIX}trackpref`;
export const SETTINGS_KEY = `${PREFIX}settings`;

/** Device-only keys that are never synced or backed up. */
export const LOCAL_ONLY_KEYS: readonly string[] = [
  `${PREFIX}outbox`,
  `${PREFIX}syncmeta`,
  `${PREFIX}passcode`,
  `${PREFIX}lastsync`,
];

type StoredCustom = { id: number; co: string; focus: string; bucket: Bucket; day: DayKey };

export type StoreState = {
  hydrated: boolean;
  records: Readonly<Record<number, CompanyRecord>>;
  clientRecords: Readonly<Record<number, CompanyRecord>>;
  custom: readonly Company[];
  presenter: boolean;
  trackPref: Readonly<Record<number, Track>>;
  settings: Settings;
  day: DayKey;
  /** Last localStorage error, shown as a warning. */
  storageError: string | null;
  /** Bumped whenever data is replaced from the cloud, so editors re-read. */
  revision: number;
};

const SERVER_STATE: StoreState = {
  hydrated: false,
  records: {},
  clientRecords: {},
  custom: [],
  presenter: false,
  trackPref: {},
  settings: DEFAULT_SETTINGS,
  day: "tue_dec_8_am",
  storageError: null,
  revision: 0,
};

let state: StoreState = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

// ---------- write listener (cloud sync hooks in here) ----------

let writeListener: ((key: string) => void) | null = null;
export function setWriteListener(fn: ((key: string) => void) | null): void {
  writeListener = fn;
}

// ---------- safe storage ----------

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function safeGet(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Writes without notifying the sync layer (used when applying cloud data). */
export function rawSet(key: string, value: string): string | null {
  try {
    const s = storage();
    if (!s) return "Storage unavailable (private mode?) — data lives only in this tab.";
    s.setItem(key, value);
    return null;
  } catch {
    return "Could not save to this device (storage full or blocked).";
  }
}

function safeSet(key: string, value: string): string | null {
  const err = rawSet(key, value);
  if (!err && !LOCAL_ONLY_KEYS.includes(key)) writeListener?.(key);
  return err;
}

function safeRemove(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function allKeys(): string[] {
  const out: string[] = [];
  try {
    const s = storage();
    if (!s) return out;
    for (let i = 0; i < s.length; i += 1) {
      const k = s.key(i);
      if (k && k.startsWith(PREFIX)) out.push(k);
    }
  } catch {
    /* ignore */
  }
  return out;
}

export function parseJson(text: string | null): unknown {
  if (text === null) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

// ---------- validation ----------

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}

function parseContact(v: unknown): Contact | null {
  if (!isObj(v)) return null;
  return {
    name: str(v.name),
    role: str(v.role),
    email: str(v.email),
    phone: str(v.phone),
    decides: v.decides === true,
  };
}

export function parseRecord(v: unknown): CompanyRecord | null {
  if (!isObj(v)) return null;
  const base = emptyRecord();
  const contacts = Array.isArray(v.contacts)
    ? v.contacts.map(parseContact).filter((c): c is Contact => c !== null).slice(0, MAX_CONTACTS)
    : base.contacts;
  const sent: SentLog[] = Array.isArray(v.sent)
    ? v.sent.flatMap((s) =>
        isObj(s) && isChannel(s.channel) && typeof s.at === "string" ? [{ channel: s.channel, at: s.at }] : [],
      )
    : [];
  return {
    contacts: contacts.length > 0 ? contacts : base.contacts,
    points: Array.isArray(v.points) ? v.points.filter((p): p is string => typeof p === "string") : [],
    sharePoints: typeof v.sharePoints === "boolean" ? v.sharePoints : true,
    tags: Array.isArray(v.tags) ? v.tags.filter(isTag) : [],
    notes: str(v.notes),
    nextStep: str(v.nextStep),
    status: isStatus(v.status) ? v.status : "Not visited",
    sent,
    draftSubject: str(v.draftSubject),
    draftBody: str(v.draftBody),
    draftWhatsapp: str(v.draftWhatsapp),
    dealValue: str(v.dealValue),
    ai: str(v.ai),
    updatedAt: str(v.updatedAt),
  };
}

function parseCustom(v: unknown): StoredCustom | null {
  if (!isObj(v)) return null;
  if (typeof v.id !== "number" || v.id < 1000) return null;
  if (typeof v.co !== "string" || v.co.trim() === "") return null;
  if (!isBucket(v.bucket) || !isDayKey(v.day)) return null;
  return { id: v.id, co: v.co, focus: str(v.focus), bucket: v.bucket, day: v.day };
}

export function parseCustomList(v: unknown): StoredCustom[] {
  return Array.isArray(v) ? v.map(parseCustom).filter((c): c is StoredCustom => c !== null) : [];
}

function parseTrackPref(v: unknown): Record<number, Track> {
  const out: Record<number, Track> = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if ((val === "job" || val === "client") && /^\d+$/.test(k)) out[Number(k)] = val;
  }
  return out;
}

/** Validates a value before it is written from a backup or the cloud. */
export function sanitizeValue(key: string, value: string): string | null {
  if (/^slens:v1:(company|client):\d+$/.test(key)) {
    const rec = parseRecord(parseJson(value));
    return rec ? JSON.stringify(rec) : null;
  }
  if (key === CUSTOM_KEY) return JSON.stringify(parseCustomList(parseJson(value)));
  if (key === TRACKPREF_KEY) return JSON.stringify(parseTrackPref(parseJson(value)));
  if (key === SETTINGS_KEY) return JSON.stringify(parseSettings(parseJson(value)));
  if (key === PRESENTER_KEY) return value === "1" ? "1" : "0";
  return null;
}

// ---------- load / subscribe ----------

function load(): StoreState {
  const records: Record<number, CompanyRecord> = {};
  const clientRecords: Record<number, CompanyRecord> = {};
  for (const key of allKeys()) {
    const m = key.match(/^slens:v1:(company|client):(\d+)$/);
    if (!m || m[2] === undefined) continue;
    const rec = parseRecord(parseJson(safeGet(key)));
    if (!rec) continue;
    if (m[1] === "company") records[Number(m[2])] = rec;
    else clientRecords[Number(m[2])] = rec;
  }
  const custom = parseCustomList(parseJson(safeGet(CUSTOM_KEY))).map(makeCustomCompany);
  return {
    hydrated: true,
    records,
    clientRecords,
    custom,
    presenter: safeGet(PRESENTER_KEY) === "1",
    trackPref: parseTrackPref(parseJson(safeGet(TRACKPREF_KEY))),
    settings: parseSettings(parseJson(safeGet(SETTINGS_KEY))),
    day: loaded ? state.day : defaultDay(),
    storageError: storage() ? null : "Storage unavailable — data lives only in this tab.",
    revision: loaded ? state.revision + 1 : 0,
  };
}

function getSnapshot(): StoreState {
  if (!loaded && typeof window !== "undefined") {
    state = load();
    loaded = true;
  }
  return state;
}

function getServerSnapshot(): StoreState {
  return SERVER_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setState(patch: Partial<StoreState>): void {
  state = { ...getSnapshot(), ...patch };
  listeners.forEach((l) => l());
}

export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Re-reads everything from localStorage (after a cloud pull or backup import). */
export function reloadFromStorage(): void {
  getSnapshot();
  state = load();
  listeners.forEach((l) => l());
}

// ---------- actions ----------

export function getRecord(id: number, track: Track = "job"): CompanyRecord {
  const snap = getSnapshot();
  return (track === "job" ? snap.records[id] : snap.clientRecords[id]) ?? emptyRecord();
}

export function saveRecord(id: number, rec: CompanyRecord, track: Track = "job"): boolean {
  const next: CompanyRecord = { ...rec, updatedAt: new Date().toISOString() };
  const err = safeSet(recordKey(id, track), JSON.stringify(next));
  const snap = getSnapshot();
  if (track === "job") setState({ records: { ...snap.records, [id]: next }, storageError: err });
  else setState({ clientRecords: { ...snap.clientRecords, [id]: next }, storageError: err });
  return err === null;
}

export function updateRecord(id: number, patch: Partial<CompanyRecord>, track: Track = "job"): boolean {
  return saveRecord(id, { ...getRecord(id, track), ...patch }, track);
}

export function setTrackPref(id: number, track: Track): void {
  const next = { ...getSnapshot().trackPref, [id]: track };
  const err = safeSet(TRACKPREF_KEY, JSON.stringify(next));
  setState({ trackPref: next, storageError: err });
}

export function saveSettings(settings: Settings): void {
  const err = safeSet(SETTINGS_KEY, JSON.stringify(settings));
  setState({ settings, storageError: err });
}

export function setDay(day: DayKey): void {
  setState({ day });
}

export function setPresenter(on: boolean): void {
  const err = safeSet(PRESENTER_KEY, on ? "1" : "0");
  setState({ presenter: on, storageError: err });
}

export function addCustomCompany(input: {
  co: string;
  focus: string;
  bucket: Bucket;
  day: DayKey;
  notes: string;
}): Company {
  const snap = getSnapshot();
  const maxId = snap.custom.reduce((m, c) => Math.max(m, c.id), 999);
  const stored: StoredCustom = {
    id: maxId + 1,
    co: input.co.trim(),
    focus: input.focus.trim(),
    bucket: input.bucket,
    day: input.day,
  };
  const list = [...parseCustomList(parseJson(safeGet(CUSTOM_KEY))).filter((c) => c.id !== stored.id), stored];
  const err = safeSet(CUSTOM_KEY, JSON.stringify(list));
  const company = makeCustomCompany(stored);
  setState({ custom: [...snap.custom, company], storageError: err });
  saveRecord(company.id, { ...emptyRecord(), notes: input.notes.trim(), status: "Met at booth" });
  return company;
}

/** Clears this device only. The cloud copy is kept and can be restored. */
export function clearAllData(): void {
  for (const k of allKeys()) {
    if (k === `${PREFIX}passcode`) continue;
    safeRemove(k);
  }
  setState({
    records: {},
    clientRecords: {},
    custom: [],
    presenter: false,
    trackPref: {},
    settings: DEFAULT_SETTINGS,
    storageError: null,
  });
}

// ---------- backup ----------

export type Backup = {
  app: "SolutionsLens";
  version: 1;
  exportedAt: string;
  entries: Record<string, string>;
};

export function exportBackup(): Backup {
  const entries: Record<string, string> = {};
  for (const k of allKeys()) {
    if (LOCAL_ONLY_KEYS.includes(k)) continue;
    const v = safeGet(k);
    if (v !== null) entries[k] = v;
  }
  return { app: "SolutionsLens", version: 1, exportedAt: new Date().toISOString(), entries };
}

/** Merges a backup into this device. */
export function importBackup(data: unknown): { ok: boolean; message: string } {
  if (!isObj(data) || data.app !== "SolutionsLens" || !isObj(data.entries)) {
    return { ok: false, message: "Not a SolutionsLens backup file." };
  }
  let count = 0;
  let err: string | null = null;
  for (const [key, value] of Object.entries(data.entries)) {
    if (typeof value !== "string" || !key.startsWith(PREFIX) || LOCAL_ONLY_KEYS.includes(key)) continue;
    if (key === CUSTOM_KEY) {
      const incoming = parseCustomList(parseJson(value));
      const existing = parseCustomList(parseJson(safeGet(CUSTOM_KEY)));
      const merged = [...existing.filter((e) => !incoming.some((i) => i.id === e.id)), ...incoming];
      err = safeSet(CUSTOM_KEY, JSON.stringify(merged)) ?? err;
      continue;
    }
    const clean = sanitizeValue(key, value);
    if (clean === null) continue;
    err = safeSet(key, clean) ?? err;
    if (/^slens:v1:(company|client):\d+$/.test(key)) count += 1;
  }
  reloadFromStorage();
  return err ? { ok: false, message: err } : { ok: true, message: `Restored ${count} record${count === 1 ? "" : "s"}.` };
}
