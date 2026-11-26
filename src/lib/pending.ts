"use client";

import type { SyncTable } from "./syncTables";

/** Local changes that still have to reach the server, persisted per account. */
type State = { marks: Record<string, number>; clears: SyncTable[] };

const SEP = "\u0000";
let storageKey: string | null = null;
let state: State = { marks: {}, clears: [] };
let onChange: (() => void) | null = null;

export function initPending(userId: string) {
  storageKey = `chesshark.pending.${userId}`;
  try {
    state = { marks: {}, clears: [], ...JSON.parse(localStorage.getItem(storageKey) ?? "{}") };
  } catch {
    state = { marks: {}, clears: [] };
  }
}

export function onPendingChange(fn: () => void) {
  onChange = fn;
}

function save() {
  if (storageKey) localStorage.setItem(storageKey, JSON.stringify(state));
  onChange?.();
}

export function markChanged(tbl: SyncTable, key: unknown) {
  if (!storageKey) return;
  const id = tbl + SEP + String(key);
  state.marks[id] = (state.marks[id] ?? 0) + 1;
  save();
}

export function markCleared(tbls: SyncTable[]) {
  if (!storageKey) return;
  for (const id of Object.keys(state.marks)) if (tbls.includes(id.split(SEP)[0] as SyncTable)) delete state.marks[id];
  state.clears = [...new Set([...state.clears, ...tbls])];
  save();
}

export function snapshotPending() {
  return {
    marks: Object.entries(state.marks).map(([id, n]) => {
      const [tbl, key] = id.split(SEP);
      return { id, n, tbl: tbl as SyncTable, key };
    }),
    clears: [...state.clears],
  };
}

export function isPending(tbl: string, key: string) {
  return (tbl + SEP + key) in state.marks;
}

/** Drops marks that were pushed, unless they changed again in the meantime. */
export function settlePending(marks: { id: string; n: number }[], clears: SyncTable[]) {
  for (const m of marks) if (state.marks[m.id] === m.n) delete state.marks[m.id];
  state.clears = state.clears.filter((t) => !clears.includes(t));
  if (storageKey) localStorage.setItem(storageKey, JSON.stringify(state));
}
