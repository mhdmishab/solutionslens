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
import { defaultDay } from "@/lib/format";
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
export const companyKey = (id: number): string => `${PREFIX}company:${id}`;
const CUSTOM_KEY = `${PREFIX}custom`;
const PRESENTER_KEY = `${PREFIX}presenter`;

type StoredCustom = { id: number; co: string; focus: string; bucket: Bucket; day: DayKey };

export type StoreState = {
  hydrated: boolean;
  records: Readonly<Record<number, CompanyRecord>>;
  custom: readonly Company[];
  presenter: boolean;
  day: DayKey;
  /** Last localStorage error, shown as a warning. */
  storageError: string | null;
};

const SERVER_STATE: StoreState = {
  hydrated: false,
  records: {},
  custom: [],
  presenter: false,
  day: "tue_dec_8_am",
  storageError: null,
};

let state: StoreState = SERVER_STATE;
let loaded = false;
const listeners = new Set<() => void>();

// ---------- safe storage ----------

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function safeGet(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): string | null {
  try {
    const s = storage();
    if (!s) return "Storage unavailable (private mode?) — data lives only in this tab.";
    s.setItem(key, value);
    return null;
  } catch {
    return "Could not save to this device (storage full or blocked).";
  }
}

function safeRemove(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    /* ignore */
  }
}

function allKeys(): string[] {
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

function parseJson(text: string | null): unknown {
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
  return { name: str(v.name), role: str(v.role), email: str(v.email), phone: str(v.phone) };
}

export function parseRecord(v: unknown): CompanyRecord | null {
  if (!isObj(v)) return null;
  const base = emptyRecord();
  const contacts = Array.isArray(v.contacts)
    ? v.contacts.map(parseContact).filter((c): c is Contact => c !== null).slice(0, MAX_CONTACTS)
    : base.contacts;
  const sent: SentLog[] = Array.isArray(v.sent)
    ? v.sent.flatMap((s) => (isObj(s) && isChannel(s.channel) && typeof s.at === "string" ? [{ channel: s.channel, at: s.at }] : []))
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

function parseCustomList(v: unknown): StoredCustom[] {
  return Array.isArray(v) ? v.map(parseCustom).filter((c): c is StoredCustom => c !== null) : [];
}

// ---------- load / subscribe ----------

function load(): StoreState {
  const records: Record<number, CompanyRecord> = {};
  for (const key of allKeys()) {
    const m = key.match(/^slens:v1:company:(\d+)$/);
    if (!m || m[1] === undefined) continue;
    const rec = parseRecord(parseJson(safeGet(key)));
    if (rec) records[Number(m[1])] = rec;
  }
  const custom = parseCustomList(parseJson(safeGet(CUSTOM_KEY))).map(makeCustomCompany);
  return {
    hydrated: true,
    records,
    custom,
    presenter: safeGet(PRESENTER_KEY) === "1",
    day: defaultDay(),
    storageError: storage() ? null : "Storage unavailable — data lives only in this tab.",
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

// ---------- actions ----------

export function getRecord(id: number): CompanyRecord {
  return getSnapshot().records[id] ?? emptyRecord();
}

export function saveRecord(id: number, rec: CompanyRecord): boolean {
  const next: CompanyRecord = { ...rec, updatedAt: new Date().toISOString() };
  const err = safeSet(companyKey(id), JSON.stringify(next));
  setState({ records: { ...getSnapshot().records, [id]: next }, storageError: err });
  return err === null;
}

export function updateRecord(id: number, patch: Partial<CompanyRecord>): boolean {
  return saveRecord(id, { ...getRecord(id), ...patch });
}

export function setDay(day: DayKey): void {
  setState({ day });
}

export function setPresenter(on: boolean): void {
  const err = safeSet(PRESENTER_KEY, on ? "1" : "0");
  setState({ presenter: on, storageError: err });
}

export function addCustomCompany(input: { co: string; focus: string; bucket: Bucket; day: DayKey; notes: string }): Company {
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

export function clearAllData(): void {
  for (const k of allKeys()) safeRemove(k);
  setState({ records: {}, custom: [], presenter: false, storageError: null });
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
    const v = safeGet(k);
    if (v !== null) entries[k] = v;
  }
  return { app: "SolutionsLens", version: 1, exportedAt: new Date().toISOString(), entries };
}

/** Merges a backup into this device. Returns how many companies were restored. */
export function importBackup(data: unknown): { ok: boolean; message: string } {
  if (!isObj(data) || data.app !== "SolutionsLens" || !isObj(data.entries)) {
    return { ok: false, message: "Not a SolutionsLens backup file." };
  }
  let count = 0;
  let err: string | null = null;
  for (const [key, value] of Object.entries(data.entries)) {
    if (typeof value !== "string" || !key.startsWith(PREFIX)) continue;
    if (/^slens:v1:company:\d+$/.test(key)) {
      const rec = parseRecord(parseJson(value));
      if (!rec) continue;
      err = safeSet(key, JSON.stringify(rec)) ?? err;
      count += 1;
    } else if (key === CUSTOM_KEY) {
      const incoming = parseCustomList(parseJson(value));
      const existing = parseCustomList(parseJson(safeGet(CUSTOM_KEY)));
      const merged = [...existing.filter((e) => !incoming.some((i) => i.id === e.id)), ...incoming];
      err = safeSet(CUSTOM_KEY, JSON.stringify(merged)) ?? err;
    } else if (key === PRESENTER_KEY) {
      err = safeSet(key, value === "1" ? "1" : "0") ?? err;
    }
  }
  const fresh = load();
  setState({ records: fresh.records, custom: fresh.custom, presenter: fresh.presenter, storageError: err });
  return err
    ? { ok: false, message: err }
    : { ok: true, message: `Restored ${count} compan${count === 1 ? "y" : "ies"}.` };
}
