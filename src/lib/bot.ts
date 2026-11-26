"use client";

import { Chess } from "chess.js";
import { getEngine } from "./engine";
import { lineToCp } from "./classify";

export type BotLevel = {
  level: number;
  name: string;
  about: string;
  depth: number;
  movetime: number;
  multiPv: number;
  /** Softmax temperature in centipawns. Higher means more random among candidates. */
  temperature: number;
  /** Chance to play a random legal move instead */
  blunder: number;
};

export const BOT_LEVELS: BotLevel[] = [
  { level: 1, name: "Newcomer", about: "Knows the rules and often hangs pieces.", depth: 2, movetime: 150, multiPv: 6, temperature: 320, blunder: 0.3 },
  { level: 2, name: "Beginner", about: "Takes free pieces but misses threats.", depth: 4, movetime: 250, multiPv: 5, temperature: 200, blunder: 0.16 },
  { level: 3, name: "Casual", about: "Plays sensibly and makes regular mistakes.", depth: 6, movetime: 350, multiPv: 5, temperature: 120, blunder: 0.08 },
  { level: 4, name: "Club player", about: "Sees simple tactics and punishes blunders.", depth: 8, movetime: 500, multiPv: 4, temperature: 70, blunder: 0.04 },
  { level: 5, name: "Advanced", about: "Solid in every phase, small inaccuracies.", depth: 10, movetime: 700, multiPv: 4, temperature: 40, blunder: 0.015 },
  { level: 6, name: "Strong", about: "Calculates cleanly and rarely misses anything.", depth: 12, movetime: 900, multiPv: 3, temperature: 18, blunder: 0 },
  { level: 7, name: "Expert", about: "Almost always plays one of the best moves.", depth: 15, movetime: 1200, multiPv: 2, temperature: 6, blunder: 0 },
  { level: 8, name: "Stockfish", about: "Full strength. Good luck.", depth: 22, movetime: 2000, multiPv: 1, temperature: 0, blunder: 0 },
];

/** Chooses the bot's move for the given position. Returns UCI. */
export async function botMove(fen: string, bot: BotLevel): Promise<string | null> {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0].lan;

  if (bot.blunder > 0 && Math.random() < bot.blunder) {
    const m = legal[Math.floor(Math.random() * legal.length)];
    return m.lan;
  }

  const res = await getEngine().analyse(fen, { depth: bot.depth, movetime: bot.movetime, multiPv: bot.multiPv });
  const lines = res.lines.filter((l) => l.pv[0]);
  if (lines.length === 0) return res.bestMove;
  if (bot.temperature <= 0 || lines.length === 1) return lines[0].pv[0];

  const sign = fen.split(" ")[1] === "w" ? 1 : -1;
  const scores = lines.map((l) => sign * lineToCp(l));
  const top = Math.max(...scores);
  const weights = scores.map((s) => Math.exp((s - top) / bot.temperature));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < lines.length; i++) {
    r -= weights[i];
    if (r <= 0) return lines[i].pv[0];
  }
  return lines[0].pv[0];
}
