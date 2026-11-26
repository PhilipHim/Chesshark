"use client";

import { Chess } from "chess.js";
import { db, getSetting, setSetting } from "./db";

export type Puzzle = {
  id: string;
  /** Position with the solver to move */
  fen: string;
  /** Solution in UCI: solver, opponent, solver, ... */
  moves: string[];
  rating: number;
  themes: string;
  /** Opponent's move that led to the puzzle position (for the arrow hint) */
  lastMove?: string;
  source: "lichess" | "chesscom-daily" | "own";
  title?: string;
};

type Row = [string, string, string, number, string, string];

const START_RATING = 800;

export const LEVELS = [
  { min: 0, name: "Bauer", icon: "♟" },
  { min: 700, name: "Springer", icon: "♞" },
  { min: 900, name: "Läufer", icon: "♝" },
  { min: 1100, name: "Turm", icon: "♜" },
  { min: 1300, name: "Dame", icon: "♛" },
  { min: 1500, name: "König", icon: "♚" },
  { min: 1700, name: "Meisteranwärter", icon: "🎖" },
  { min: 1900, name: "Kandidat", icon: "🏅" },
  { min: 2100, name: "Meister", icon: "🏆" },
  { min: 2300, name: "Großmeister", icon: "👑" },
];

export function levelFor(rating: number) {
  let idx = 0;
  LEVELS.forEach((l, i) => {
    if (rating >= l.min) idx = i;
  });
  const next = LEVELS[idx + 1];
  const cur = LEVELS[idx];
  const progress = next ? (rating - cur.min) / (next.min - cur.min) : 1;
  return { index: idx, current: cur, next, progress: Math.max(0, Math.min(1, progress)) };
}

export async function getPuzzleRating(): Promise<number> {
  return Number((await getSetting("puzzleRating")) ?? START_RATING);
}

const bucketCache = new Map<number, Row[]>();
async function loadBucket(bucket: number): Promise<Row[]> {
  const cached = bucketCache.get(bucket);
  if (cached) return cached;
  const res = await fetch(`/puzzles/${bucket}.json`);
  const rows = (await res.json()) as Row[];
  bucketCache.set(bucket, rows);
  return rows;
}

function rowToPuzzle(r: Row): Puzzle {
  return { id: r[0], fen: r[1], moves: r[2].split(" "), rating: r[3], themes: r[4], lastMove: r[5], source: "lichess" };
}

export async function nextPuzzle(opts: { theme?: string } = {}): Promise<Puzzle> {
  const rating = await getPuzzleRating();
  const done = new Set((await db.puzzleAttempts.toArray()).map((a) => a.puzzleId));
  const offsets = [0, 100, -100, 200, -200, 300];
  const shuffled = [...offsets.slice(0, 3)].sort(() => Math.random() - 0.5).concat(offsets.slice(3));
  for (const off of shuffled) {
    const bucket = Math.min(2800, Math.max(400, Math.round((rating + off) / 100) * 100));
    const rows = (await loadBucket(bucket)).filter(
      (r) => !done.has(r[0]) && (!opts.theme || r[4].split(" ").includes(opts.theme)),
    );
    if (rows.length) return rowToPuzzle(rows[Math.floor(Math.random() * rows.length)]);
  }
  const rows = await loadBucket(1000);
  return rowToPuzzle(rows[Math.floor(Math.random() * rows.length)]);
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

/** Records a solved/failed puzzle and updates rating and day streak. */
export async function recordAttempt(p: Puzzle, success: boolean): Promise<{ rating: number; delta: number }> {
  const rating = await getPuzzleRating();
  let next = rating;
  if (p.source === "lichess") {
    const count = await db.puzzleAttempts.count();
    const k = count < 20 ? 40 : 24;
    const expected = 1 / (1 + 10 ** ((p.rating - rating) / 400));
    next = Math.round(rating + k * ((success ? 1 : 0) - expected));
    next = Math.max(100, next);
    await setSetting("puzzleRating", String(next));
  }
  await db.puzzleAttempts.add({ puzzleId: p.id, success, ratingAfter: next, at: Date.now() });

  const today = new Date().toDateString();
  const last = await getSetting("streakDay");
  if (last !== today) {
    const yesterday = new Date(Date.now() - 86_400_000).toDateString();
    const streak = last === yesterday ? Number((await getSetting("streak")) ?? 0) + 1 : 1;
    await setSetting("streak", String(streak));
    await setSetting("streakDay", today);
  }
  return { rating: next, delta: next - rating };
}

export async function getStreak(): Promise<number> {
  const last = await getSetting("streakDay");
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86_400_000).toDateString();
  if (last !== today && last !== yesterday) return 0;
  return Number((await getSetting("streak")) ?? 0);
}

export const THEMES: { id: string; label: string }[] = [
  { id: "mateIn1", label: "Matt in 1" },
  { id: "mateIn2", label: "Matt in 2" },
  { id: "fork", label: "Gabel" },
  { id: "pin", label: "Fesselung" },
  { id: "skewer", label: "Spieß" },
  { id: "discoveredAttack", label: "Abzugsangriff" },
  { id: "hangingPiece", label: "Hängende Figur" },
  { id: "backRankMate", label: "Grundreihenmatt" },
  { id: "sacrifice", label: "Opfer" },
  { id: "endgame", label: "Endspiel" },
];
