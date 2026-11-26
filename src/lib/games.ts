"use client";

import { Chess } from "chess.js";
import { db, getSetting, setSetting, type GameRecord } from "./db";

const API = "https://api.chess.com/pub";

type ChessComPlayer = { username: string; rating: number; result: string };
type ChessComGame = {
  url: string;
  pgn?: string;
  end_time: number;
  time_class: string;
  rules: string;
  white: ChessComPlayer;
  black: ChessComPlayer;
  eco?: string;
};

function openingFromEcoUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const slug = url.split("/openings/")[1];
  if (!slug) return undefined;
  return decodeURIComponent(slug)
    .split(/-\d/)[0]
    .replace(/-/g, " ")
    .trim();
}

function resultOf(g: ChessComGame): string {
  if (g.white.result === "win") return "1-0";
  if (g.black.result === "win") return "0-1";
  return "½-½";
}

function toRecord(g: ChessComGame, user: string): GameRecord | null {
  if (!g.pgn || g.rules !== "chess") return null;
  const lower = user.toLowerCase();
  const userColor =
    g.white.username.toLowerCase() === lower ? "w" : g.black.username.toLowerCase() === lower ? "b" : null;
  return {
    id: `cc-${g.url.split("/").pop()}`,
    source: "chesscom",
    pgn: g.pgn,
    white: g.white.username,
    black: g.black.username,
    whiteElo: g.white.rating,
    blackElo: g.black.rating,
    result: resultOf(g),
    endTime: g.end_time * 1000,
    timeClass: g.time_class,
    userColor,
    opening: openingFromEcoUrl(g.eco),
    url: g.url,
  };
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (res.status === 404) throw new Error("Benutzer bei chess.com nicht gefunden");
  if (!res.ok) throw new Error(`chess.com antwortet mit Fehler ${res.status}`);
  return res.json() as Promise<T>;
}

/**
 * Loads new games for the saved chess.com user. The current month is always
 * re-fetched; older months only once (they cannot change anymore).
 */
export async function syncChessCom(opts: { months?: number } = {}): Promise<number> {
  const user = await getSetting("chesscomUser");
  if (!user) return 0;
  const { archives } = await getJson<{ archives: string[] }>(
    `${API}/player/${encodeURIComponent(user.toLowerCase())}/games/archives`,
  );
  const fetched = new Set(JSON.parse((await getSetting("fetchedArchives")) ?? "[]") as string[]);
  const months = opts.months ?? 3;
  const recent = archives.slice(-months);
  const latest = archives[archives.length - 1];
  let added = 0;
  for (const url of recent.reverse()) {
    if (fetched.has(url) && url !== latest) continue;
    const { games } = await getJson<{ games: ChessComGame[] }>(url);
    const records = games.map((g) => toRecord(g, user)).filter((r): r is GameRecord => r !== null);
    const existing = new Set((await db.games.bulkGet(records.map((r) => r.id))).filter(Boolean).map((r) => r!.id));
    added += records.filter((r) => !existing.has(r.id)).length;
    await db.games.bulkPut(records);
    if (url !== latest) fetched.add(url);
  }
  await setSetting("fetchedArchives", JSON.stringify([...fetched]));
  await setSetting("lastSync", String(Date.now()));
  return added;
}

/** Imports a PGN pasted by the user (e.g. bot or coach games). */
export async function importPgn(pgn: string): Promise<string> {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn.trim());
  } catch {
    throw new Error("Das sieht nicht nach einer gültigen Partie (PGN) aus.");
  }
  if (chess.history().length === 0) throw new Error("Die Partie enthält keine Züge.");
  const h = chess.getHeaders();
  const user = ((await getSetting("chesscomUser")) ?? "").toLowerCase();
  const white = h.White ?? "Weiß";
  const black = h.Black ?? "Schwarz";
  const userColor = user && white.toLowerCase() === user ? "w" : user && black.toLowerCase() === user ? "b" : null;
  const link = h.Link ?? h.Site;
  const fromCc = link?.includes("chess.com/game") ? link.split("/").pop() : undefined;
  const id = fromCc ? `cc-${fromCc}` : `pgn-${hash(chess.history().join(" ") + white + black)}`;
  const date = h.UTCDate ?? h.Date;
  const parsed = date ? Date.parse(date.replace(/\./g, "-")) : NaN;
  await db.games.put({
    id,
    source: fromCc ? "chesscom" : "pgn",
    pgn: pgn.trim(),
    white,
    black,
    whiteElo: h.WhiteElo ? Number(h.WhiteElo) : undefined,
    blackElo: h.BlackElo ? Number(h.BlackElo) : undefined,
    result: h.Result === "1/2-1/2" ? "½-½" : (h.Result ?? "*"),
    endTime: Number.isNaN(parsed) ? Date.now() : parsed,
    timeClass: "importiert",
    userColor: userColor || null,
    opening: openingFromEcoUrl(h.ECOUrl) ?? h.Opening,
    url: link?.startsWith("http") ? link : undefined,
  });
  return id;
}

function hash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
