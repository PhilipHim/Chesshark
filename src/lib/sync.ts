"use client";

import type { Table } from "dexie";
import { useEffect, useState } from "react";
import { db, FROM_SERVER } from "./db";
import { isPending, onPendingChange, settlePending, snapshotPending } from "./pending";
import { readUser } from "./session";
import type { SyncTable } from "./syncTables";

const MAX_CHUNK = 1_000_000;
const PUSH_DELAY = 2_000;
const INTERVAL = 60_000;

let running: Promise<void> | null = null;
let started = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;

const cursorKey = () => `chesshark.cursor.${readUser()?.id}`;

async function push() {
  const { marks, clears } = snapshotPending();
  if (!marks.length && !clears.length) return;

  const byTable = new Map<SyncTable, typeof marks>();
  for (const m of marks) byTable.set(m.tbl, [...(byTable.get(m.tbl) ?? []), m]);

  const records: { tbl: SyncTable; key: string; data: unknown; mark: (typeof marks)[number] }[] = [];
  for (const [tbl, list] of byTable) {
    const table = db.table(tbl) as Table<unknown, string>;
    const keys = list.map((m) => m.key);
    const rows = await table.bulkGet(keys);
    list.forEach((m, i) => records.push({ tbl, key: m.key, data: rows[i] ?? null, mark: m }));
  }

  let chunk: typeof records = [];
  let size = 0;
  let first = true;
  const send = async () => {
    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        records: chunk.map(({ tbl, key, data }) => ({ tbl, key, data })),
        clear: first ? clears : [],
      }),
    });
    if (!res.ok) throw new Error(`sync push ${res.status}`);
    const { before, after } = (await res.json()) as { before: number; after: number };
    if (Number(localStorage.getItem(cursorKey()) ?? 0) >= before) localStorage.setItem(cursorKey(), String(after));
    settlePending(
      chunk.map((r) => r.mark),
      first ? clears : [],
    );
    first = false;
    chunk = [];
    size = 0;
  };
  for (const r of records) {
    const s = JSON.stringify(r.data).length;
    if (chunk.length && size + s > MAX_CHUNK) await send();
    chunk.push(r);
    size += s;
  }
  if (chunk.length || first) await send();
}

async function pull() {
  let since = Number(localStorage.getItem(cursorKey()) ?? 0);
  for (;;) {
    const res = await fetch(`/api/sync?since=${since}`);
    if (!res.ok) throw new Error(`sync pull ${res.status}`);
    const page = (await res.json()) as {
      records: { tbl: SyncTable; key: string; data: unknown }[];
      cursor: number;
      more: boolean;
    };
    const fresh = page.records.filter((r) => !isPending(r.tbl, r.key));
    const tables = [...new Set(fresh.map((r) => r.tbl))];
    if (tables.length) {
      await db.transaction("rw", tables, async (tx) => {
        (tx as unknown as Record<symbol, boolean>)[FROM_SERVER] = true;
        for (const tbl of tables) {
          const table = db.table(tbl) as Table<unknown, string>;
          const rows = fresh.filter((r) => r.tbl === tbl);
          const puts = rows.filter((r) => r.data != null).map((r) => r.data);
          const dels = rows.filter((r) => r.data == null).map((r) => r.key);
          if (puts.length) await table.bulkPut(puts);
          if (dels.length) await table.bulkDelete(dels);
        }
      });
    }
    since = page.cursor;
    localStorage.setItem(cursorKey(), String(since));
    if (!page.more) break;
  }
}

/** Pushes local changes, then pulls everything newer than the last cursor. Safe to call often. */
export function syncNow(): Promise<void> {
  if (!readUser()) return Promise.resolve();
  if (!running) {
    running = (async () => {
      try {
        await push();
        await pull();
      } catch (e) {
        if (navigator.onLine) console.warn(e);
      } finally {
        running = null;
      }
    })();
  }
  return running;
}

/** Sends whatever is still local, without pulling. Used before signing out. */
export async function pushNow(): Promise<void> {
  if (running) await running;
  await push().catch(() => {});
}

/** True once this device has pulled the account's data at least once. */
export function useFirstSync(): boolean {
  const [done, setDone] = useState(() => localStorage.getItem(cursorKey()) !== null);
  useEffect(() => {
    if (!done) void syncNow().then(() => setDone(true));
  }, [done]);
  return done;
}

export function startSync() {
  if (started) return;
  started = true;
  onPendingChange(() => {
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => void syncNow(), PUSH_DELAY);
  });
  void syncNow();
  setInterval(() => void syncNow(), INTERVAL);
  window.addEventListener("online", () => void syncNow());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void syncNow();
  });
}
