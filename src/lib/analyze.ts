"use client";

import { Chess, type Move } from "chess.js";
import { getEngine, type PositionEval } from "./engine";
import { classify, gameAccuracy, lineToCp, moveAccuracy, PIECE_VALUE, winPercent, type MoveClass } from "./classify";
import { db, type AnalysisRecord, type MoveAnalysis } from "./db";

export const ANALYSIS_VERSION = 2;

// movetime is the hard cap per position. Depth only lets quiet positions finish sooner.
// Normal on a 60-move game is about 8 seconds, not minutes.
export const DEPTHS = {
  schnell: { depth: 10, movetime: 40 },
  normal: { depth: 12, movetime: 70 },
  gruendlich: { depth: 15, movetime: 160 },
} as const;
export type DepthKey = keyof typeof DEPTHS;

export function movesFromPgn(pgn: string): { start: string; moves: Move[] } {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const moves = chess.history({ verbose: true });
  const start = moves[0]?.before ?? chess.fen();
  return { start, moves };
}

function material(fen: string, color: "w" | "b"): number {
  const board = fen.split(" ")[0];
  let sum = 0;
  for (const ch of board) {
    const lower = ch.toLowerCase();
    if (!(lower in PIECE_VALUE)) continue;
    const isWhite = ch !== lower;
    sum += (isWhite === (color === "w") ? 1 : -1) * PIECE_VALUE[lower];
  }
  return sum;
}

export function uciToSanLine(fen: string, uci: string[], max = 6): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const u of uci.slice(0, max)) {
    try {
      const m = chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      out.push(m.san);
    } catch {
      break;
    }
  }
  return out;
}

/**
 * How much material the opponent could grab right after the move, net of what
 * the move itself captured. A simple static-exchange estimate: capturing an
 * undefended piece wins its value, a defended one wins value minus attacker.
 */
function sacrificeAmount(move: Move): number {
  const taken = move.captured ? PIECE_VALUE[move.captured] : 0;
  // Pieces that already hung before the move are not a new sacrifice
  const parts = move.before.split(" ");
  parts[1] = parts[1] === "w" ? "b" : "w";
  parts[3] = "-";
  const already = hangingValue(parts.join(" "), move.color);
  const now = hangingValue(move.after, move.color);
  return now > already ? now - taken : 0;
}

function hangingValue(fen: string, owner: "w" | "b"): number {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return 0;
  }
  let best = 0;
  for (const c of chess.moves({ verbose: true })) {
    if (!c.captured) continue;
    const value = PIECE_VALUE[c.captured];
    chess.move(c);
    const defended = chess.isAttacked(c.to, owner);
    chess.undo();
    best = Math.max(best, defended ? value - PIECE_VALUE[c.piece] : value);
  }
  return best;
}

function terminalEval(fen: string): PositionEval | null {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) {
    const mate = chess.turn() === "w" ? -1 : 1;
    return { fen, bestMove: null, lines: [{ cp: null, mate, pv: [], depth: 0 }] };
  }
  if (chess.isDraw() || chess.isStalemate()) {
    return { fen, bestMove: null, lines: [{ cp: 0, mate: null, pv: [], depth: 0 }] };
  }
  return null;
}

function moverWin(e: PositionEval, idx: number, mover: "w" | "b"): number | null {
  const line = e.lines[idx];
  if (!line) return null;
  const w = winPercent(lineToCp(line));
  return mover === "w" ? w : 100 - w;
}

export async function analyzeGame(
  gameId: string,
  pgn: string,
  depthKey: DepthKey,
  onProgress: (done: number, total: number) => void,
): Promise<AnalysisRecord> {
  const { start, moves } = movesFromPgn(pgn);
  const fens = [start, ...moves.map((m) => m.after)];
  const engine = getEngine();
  const { depth, movetime } = DEPTHS[depthKey];

  const evals: (PositionEval | undefined)[] = new Array(fens.length);
  const jobs: number[] = [];
  for (let i = 0; i < fens.length; i++) {
    const terminal = terminalEval(fens[i]);
    if (terminal) {
      evals[i] = terminal;
      continue;
    }
    // One legal move: its value is the value of the position it leads to.
    let forced = false;
    try {
      forced = new Chess(fens[i]).moves().length === 1 && i < fens.length - 1;
    } catch {
      forced = false;
    }
    if (!forced) jobs.push(i);
  }

  for (let n = 0; n < jobs.length; n++) {
    const i = jobs[n];
    evals[i] = await engine.analyse(fens[i], { depth, movetime, multiPv: 2 });
    onProgress(n + 1, jobs.length);
  }

  for (let i = fens.length - 1; i >= 0; i--) {
    if (evals[i]) continue;
    const next = evals[i + 1];
    const only = new Chess(fens[i]).moves({ verbose: true })[0];
    const uci = only ? only.from + only.to + (only.promotion ?? "") : "";
    const line = next?.lines[0];
    evals[i] = {
      fen: fens[i],
      bestMove: uci || null,
      lines: line
        ? [{ cp: line.cp, mate: line.mate, pv: uci ? [uci, ...line.pv] : line.pv, depth: line.depth }]
        : [],
    };
  }

  const result: MoveAnalysis[] = [];
  const accs: Record<"w" | "b", number[]> = { w: [], b: [] };
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const mover = m.color;
    const before = evals[i]!;
    const after = evals[i + 1]!;
    const uci = m.from + m.to + (m.promotion ?? "");
    const bestUci = before.lines[0]?.pv[0] ?? before.bestMove;
    const winBest = moverWin(before, 0, mover) ?? 50;
    const winSecond = moverWin(before, 1, mover);
    const winAfter = moverWin(after, 0, mover) ?? 50;
    const legal = new Chess(m.before).moves().length;
    const prev = result[i - 1]?.cls;

    const isRecapture = !!m.captured && i > 0 && !!moves[i - 1].captured && moves[i - 1].to === m.to;
    const cls: MoveClass = classify({
      winBest,
      winAfter,
      // An obvious recapture is never "great", even if it is the only good move
      winSecond: isRecapture ? null : winSecond,
      playedIsBest: uci === bestUci,
      legalMoves: legal,
      sacrifice: sacrificeAmount(m),
      opponentErred: prev === "mistake" || prev === "blunder" || prev === "miss",
    });
    const acc = moveAccuracy(winBest, winAfter);
    accs[mover].push(acc);

    result.push({
      ply: i + 1,
      san: m.san,
      uci,
      color: mover,
      fenBefore: m.before,
      fenAfter: m.after,
      evalAfter: lineToCp(after.lines[0]),
      mateAfter: after.lines[0]?.mate ?? null,
      bestUci: bestUci ?? null,
      bestSan: bestUci ? (uciToSanLine(m.before, [bestUci])[0] ?? null) : null,
      bestLineSan: uciToSanLine(m.before, before.lines[0]?.pv ?? []),
      replyLineSan: uciToSanLine(m.after, after.lines[0]?.pv ?? [], 4),
      cls,
      winBefore: winBest,
      winAfter,
      accuracy: acc,
    });
  }

  const record: AnalysisRecord = {
    gameId,
    version: ANALYSIS_VERSION,
    startEval: lineToCp(evals[0]!.lines[0]),
    moves: result,
    accuracy: { w: gameAccuracy(accs.w), b: gameAccuracy(accs.b) },
    createdAt: Date.now(),
  };
  await db.analyses.put(record);
  return record;
}
