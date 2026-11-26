"use client";

import Dexie, { type EntityTable } from "dexie";
import type { MoveClass } from "./classify";
import { initPending, markChanged } from "./pending";
import { readUser } from "./session";
import { SYNC_TABLES } from "./syncTables";

export type GameRecord = {
  id: string;
  source: "chesscom" | "pgn";
  pgn: string;
  white: string;
  black: string;
  whiteElo?: number;
  blackElo?: number;
  result: string;
  endTime: number;
  timeClass?: string;
  userColor: "w" | "b" | null;
  opening?: string;
  url?: string;
};

export type MoveAnalysis = {
  ply: number;
  san: string;
  uci: string;
  color: "w" | "b";
  fenBefore: string;
  fenAfter: string;
  /** White-POV centipawns after the move (mates mapped to ±10000) */
  evalAfter: number;
  mateAfter: number | null;
  bestUci: string | null;
  bestSan: string | null;
  bestLineSan: string[];
  /** Engine continuation after the played move */
  replyLineSan: string[];
  cls: MoveClass;
  winBefore: number;
  winAfter: number;
  accuracy: number;
};

export type AnalysisRecord = {
  gameId: string;
  version: number;
  startEval: number;
  moves: MoveAnalysis[];
  accuracy: { w: number; b: number };
  createdAt: number;
};

export type MoveExplanation = { text: string; tip?: string };

export type ExplanationRecord = {
  gameId: string;
  summary: string;
  lessons: string[];
  moves: Record<number, MoveExplanation>;
  createdAt: number;
};

export type SettingRecord = { key: string; value: string };

export type PuzzleAttempt = {
  id: string;
  puzzleId: string;
  success: boolean;
  ratingAfter: number;
  at: number;
};

export type LessonProgress = { id: string; done: boolean; at: number };

/** Stars per level of one puzzle theme, index 0 = level 1. 0 means not passed yet. */
export type ThemeProgress = { theme: string; stars: number[]; updatedAt: number };

class ChessharkDB extends Dexie {
  games!: EntityTable<GameRecord, "id">;
  analyses!: EntityTable<AnalysisRecord, "gameId">;
  explanations!: EntityTable<ExplanationRecord, "gameId">;
  settings!: EntityTable<SettingRecord, "key">;
  puzzleAttempts!: EntityTable<PuzzleAttempt, "id">;
  lessons!: EntityTable<LessonProgress, "id">;
  themeProgress!: EntityTable<ThemeProgress, "theme">;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      games: "id, endTime, source",
      analyses: "gameId",
      explanations: "gameId",
      settings: "key",
      puzzleAttempts: "id, puzzleId, at",
      lessons: "id",
      themeProgress: "theme, updatedAt",
    });
  }
}

/** Transactions tagged this way come from the server and must not be pushed back. */
export const FROM_SERVER = Symbol("fromServer");

function trackChanges(d: ChessharkDB) {
  for (const tbl of SYNC_TABLES) {
    const table = d.table(tbl);
    const skip = (trans: unknown) => Boolean((trans as Record<symbol, boolean>)[FROM_SERVER]);
    table.hook("creating", function (primKey, _obj, trans) {
      if (skip(trans)) return;
      this.onsuccess = (key) => markChanged(tbl, key ?? primKey);
    });
    table.hook("updating", function (_mods, primKey, _obj, trans) {
      if (skip(trans)) return;
      this.onsuccess = () => markChanged(tbl, primKey);
    });
    table.hook("deleting", function (primKey, _obj, trans) {
      if (skip(trans)) return;
      this.onsuccess = () => markChanged(tbl, primKey);
    });
  }
}

function openDb() {
  const user = readUser();
  if (typeof window !== "undefined") void Dexie.delete("chesser");
  const d = new ChessharkDB(user ? `chesshark-${user.id}` : "chesshark-guest");
  if (user) {
    initPending(user.id);
    trackChanges(d);
  }
  return d;
}

export const db = openDb();

export async function getSetting(key: string): Promise<string | undefined> {
  return (await db.settings.get(key))?.value;
}

export async function setSetting(key: string, value: string) {
  await db.settings.put({ key, value });
}
