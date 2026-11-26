"use client";

import { CLASS_INFO, type MoveClass } from "./classify";
import { db, type AnalysisRecord, type ExplanationRecord, type GameRecord, type MoveAnalysis, type MoveExplanation } from "./db";

const IMPORTANT: MoveClass[] = ["brilliant", "great", "inaccuracy", "mistake", "miss", "blunder"];

export function formatEval(cp: number): string {
  if (Math.abs(cp) >= 9000) {
    const n = Math.max(1, Math.round((10000 - Math.abs(cp)) / 10));
    return `${cp > 0 ? "" : "-"}M${n}`;
  }
  const v = cp / 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
}

export function moveLabel(ply: number): string {
  const n = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${n}.` : `${n}...`;
}

const colorName = (c: "w" | "b") => (c === "w" ? "Weiß" : "Schwarz");

function toMoment(m: MoveAnalysis, prevEval: number) {
  return {
    ply: m.ply,
    moveLabel: `${moveLabel(m.ply)} ${m.san}`,
    color: colorName(m.color),
    san: m.san,
    cls: CLASS_INFO[m.cls].label,
    evalBefore: formatEval(prevEval),
    evalAfter: formatEval(m.evalAfter),
    bestSan: m.bestSan,
    bestLine: m.bestLineSan,
    replyLine: m.replyLineSan,
    fenBefore: m.fenBefore,
  };
}

function moveList(a: AnalysisRecord) {
  return a.moves.map((m) => (m.color === "w" ? `${moveLabel(m.ply)} ${m.san}` : m.san)).join(" ");
}

export function keyMoments(a: AnalysisRecord, userColor: "w" | "b" | null): MoveAnalysis[] {
  const picked = a.moves.filter((m) => {
    if (!IMPORTANT.includes(m.cls)) return false;
    if (!userColor || m.color === userColor) return true;
    // Opponent: only their real mistakes and their brilliant ideas
    return m.cls === "blunder" || m.cls === "mistake" || m.cls === "brilliant";
  });
  // Keep the explanation request small enough for the free tier
  const severity = (m: MoveAnalysis) => Math.abs(m.winBefore - m.winAfter) + (m.cls === "brilliant" ? 100 : 0);
  return picked
    .sort((x, y) => severity(y) - severity(x))
    .slice(0, 24)
    .sort((x, y) => x.ply - y.ply);
}

async function post<T>(body: unknown): Promise<T> {
  const res = await fetch("/api/explain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Erklärung fehlgeschlagen");
  return data as T;
}

export async function explainGame(game: GameRecord, a: AnalysisRecord): Promise<ExplanationRecord> {
  const moments = keyMoments(a, game.userColor);
  const res = await post<{ summary: string; lessons: string[]; moves: { ply: number; text: string; tip: string }[] }>({
    kind: "game",
    white: game.white,
    black: game.black,
    userColor: game.userColor ? colorName(game.userColor) : null,
    opening: game.opening,
    result: game.result,
    accuracy: { white: a.accuracy.w, black: a.accuracy.b },
    moves: moveList(a),
    moments: moments.map((m) => toMoment(m, a.moves[m.ply - 2]?.evalAfter ?? a.startEval)),
  });
  const record: ExplanationRecord = {
    gameId: game.id,
    summary: res.summary,
    lessons: res.lessons,
    moves: Object.fromEntries(res.moves.map((m) => [m.ply, { text: m.text, tip: m.tip }])),
    createdAt: Date.now(),
  };
  await db.explanations.put(record);
  return record;
}

export async function explainMove(game: GameRecord, a: AnalysisRecord, m: MoveAnalysis): Promise<MoveExplanation> {
  const res = await post<MoveExplanation>({
    kind: "move",
    userColor: game.userColor ? colorName(game.userColor) : null,
    moves: moveList({ ...a, moves: a.moves.slice(0, m.ply) }),
    moment: toMoment(m, a.moves[m.ply - 2]?.evalAfter ?? a.startEval),
  });
  const existing = await db.explanations.get(game.id);
  const record: ExplanationRecord = existing ?? {
    gameId: game.id,
    summary: "",
    lessons: [],
    moves: {},
    createdAt: Date.now(),
  };
  record.moves[m.ply] = res;
  await db.explanations.put(record);
  return res;
}

export async function explainPuzzle(
  fen: string,
  solutionSan: string[],
  themes: string,
  lang: "de" | "en" = "de",
): Promise<MoveExplanation> {
  return post<MoveExplanation>({
    kind: "puzzle",
    fen,
    toMove: fen.split(" ")[1] === "w" ? "Weiß" : "Schwarz",
    solution: solutionSan,
    themes,
    lang,
  });
}
