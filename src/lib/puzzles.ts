"use client";

import { Chess } from "chess.js";
import { db, getSetting, setSetting, type ThemeProgress } from "./db";

export type Puzzle = {
  id: string;
  /** Position with the solver to move */
  fen: string;
  /** Solution in UCI: solver, opponent, solver, ... */
  moves: string[];
  rating: number;
  themes: string;
  /** Opponent's move that led to the puzzle position */
  lastMove?: string;
  source: "lichess" | "chesscom-daily" | "own";
  title?: string;
};

type Row = [string, string, string, number, string];

export * from "./puzzleThemes";
import { LEVEL_COUNT, PASS_SCORE, PUZZLES_PER_LEVEL } from "./puzzleThemes";

const themeCache = new Map<string, Row[][]>();
async function loadTheme(theme: string): Promise<Row[][]> {
  const cached = themeCache.get(theme);
  if (cached) return cached;
  const res = await fetch(`/puzzles/themes/${theme}.json`);
  if (!res.ok) throw new Error("Puzzles could not be loaded.");
  const levels = (await res.json()) as Row[][];
  themeCache.set(theme, levels);
  return levels;
}

let indexCache: Record<string, [number, number][]> | null = null;
/** Rating range per level, per theme */
export async function levelRanges(): Promise<Record<string, [number, number][]>> {
  if (indexCache) return indexCache;
  indexCache = (await (await fetch("/puzzles/index.json")).json()) as Record<string, [number, number][]>;
  return indexCache;
}

function rowToPuzzle(r: Row, theme: string): Puzzle {
  return { id: r[0], fen: r[1], moves: r[2].split(" "), rating: r[3], themes: theme, lastMove: r[4], source: "lichess" };
}

/** Picks the puzzles for one level, preferring ones not solved before. */
export async function levelPuzzles(theme: string, level: number): Promise<Puzzle[]> {
  const rows = (await loadTheme(theme))[level - 1] ?? [];
  const seen = new Set(
    (await db.puzzleAttempts.where("puzzleId").anyOf(rows.map((r) => r[0])).toArray()).map((a) => a.puzzleId),
  );
  const shuffled = [...rows].sort(() => Math.random() - 0.5);
  const fresh = shuffled.filter((r) => !seen.has(r[0]));
  const old = shuffled.filter((r) => seen.has(r[0]));
  return [...fresh, ...old]
    .slice(0, PUZZLES_PER_LEVEL)
    .sort((a, b) => a[3] - b[3])
    .map((r) => rowToPuzzle(r, theme));
}

export function emptyProgress(theme: string): ThemeProgress {
  return { theme, stars: Array(LEVEL_COUNT).fill(0), updatedAt: 0 };
}

/** Highest level that can be played (1-based). */
export function unlockedLevel(p: ThemeProgress | undefined): number {
  if (!p) return 1;
  const firstOpen = p.stars.findIndex((s) => s === 0);
  return firstOpen === -1 ? LEVEL_COUNT : firstOpen + 1;
}

export function passedCount(p: ThemeProgress | undefined): number {
  return p ? p.stars.filter((s) => s > 0).length : 0;
}

export function starsFor(score: number): number {
  if (score >= PUZZLES_PER_LEVEL) return 3;
  if (score >= PUZZLES_PER_LEVEL - 1) return 2;
  if (score >= PASS_SCORE) return 1;
  return 0;
}

/** Saves a finished level. Returns the stars earned (0 = not passed). */
export async function completeLevel(theme: string, level: number, score: number): Promise<number> {
  const stars = starsFor(score);
  const current = (await db.themeProgress.get(theme)) ?? emptyProgress(theme);
  const next = [...current.stars];
  next[level - 1] = Math.max(next[level - 1] ?? 0, stars);
  await db.themeProgress.put({ theme, stars: next, updatedAt: Date.now() });
  await setSetting("lastTheme", theme);
  return stars;
}

export async function dailyPuzzle(): Promise<Puzzle | null> {
  try {
    const res = await fetch("https://api.chess.com/pub/puzzle", { cache: "no-store" });
    if (!res.ok) return null;
    const d = (await res.json()) as { title: string; fen: string; pgn: string; publish_time: number };
    const chess = new Chess();
    chess.loadPgn(d.pgn);
    const moves = chess.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ""));
    return {
      id: `daily-${d.publish_time}`,
      fen: d.fen,
      moves,
      rating: 0,
      themes: "",
      source: "chesscom-daily",
      title: d.title,
    };
  } catch {
    return null;
  }
}

/** Positions from the user's own analysed games where they went wrong. */
export async function mistakePuzzles(): Promise<Puzzle[]> {
  const [games, analyses] = await Promise.all([db.games.toArray(), db.analyses.toArray()]);
  const colorOf = new Map(games.map((g) => [g.id, g.userColor]));
  const out: Puzzle[] = [];
  for (const a of analyses) {
    const color = colorOf.get(a.gameId);
    for (const m of a.moves) {
      if (color && m.color !== color) continue;
      if (!["mistake", "blunder", "miss"].includes(m.cls) || !m.bestUci || m.winBefore < 60) continue;
      out.push({
        id: `own-${a.gameId}-${m.ply}`,
        fen: m.fenBefore,
        moves: [m.bestUci],
        rating: 0,
        themes: "",
        source: "own",
        title: `Move ${Math.ceil(m.ply / 2)} of your game. You played ${m.san}.`,
      });
    }
  }
  return out.sort(() => Math.random() - 0.5);
}

/** Records one attempt and keeps the day streak. */
export async function recordAttempt(p: Puzzle, success: boolean): Promise<void> {
  await db.puzzleAttempts.add({ id: crypto.randomUUID(), puzzleId: p.id, success, ratingAfter: 0, at: Date.now() });
  const today = new Date().toDateString();
  const last = await getSetting("streakDay");
  if (last !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toDateString();
    const streak = last === yesterday ? Number((await getSetting("streak")) ?? 0) + 1 : 1;
    await setSetting("streak", String(streak));
    await setSetting("streakDay", today);
  }
}

export async function getStreak(): Promise<number> {
  const last = await getSetting("streakDay");
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86_400_000).toDateString();
  if (last !== today && last !== yesterday) return 0;
  return Number((await getSetting("streak")) ?? 0);
}
