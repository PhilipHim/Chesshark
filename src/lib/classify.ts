import type { EngineLine } from "./engine";

export type MoveClass =
  | "brilliant"
  | "great"
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "miss"
  | "blunder"
  | "forced";

export const CLASS_INFO: Record<MoveClass, { label: string; symbol: string; color: string }> = {
  brilliant: { label: "Brillant", symbol: "!!", color: "#1baca6" },
  great: { label: "Großartig", symbol: "!", color: "#5c8bb0" },
  best: { label: "Bester Zug", symbol: "★", color: "#81b64c" },
  excellent: { label: "Exzellent", symbol: "✓", color: "#81b64c" },
  good: { label: "Gut", symbol: "+", color: "#95b776" },
  inaccuracy: { label: "Ungenauigkeit", symbol: "?!", color: "#f7c631" },
  mistake: { label: "Fehler", symbol: "?", color: "#ffa459" },
  miss: { label: "Verpasst", symbol: "✗", color: "#ff7769" },
  blunder: { label: "Patzer", symbol: "??", color: "#fa412d" },
  forced: { label: "Erzwungen", symbol: "→", color: "#97a5b0" },
};

export const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Evaluation in centipawns from White's view, mates mapped to large values. */
export function lineToCp(line: Pick<EngineLine, "cp" | "mate"> | undefined): number {
  if (!line) return 0;
  if (line.mate !== null && line.mate !== undefined) {
    if (line.mate === 0) return 0;
    return Math.sign(line.mate) * (10000 - Math.abs(line.mate) * 10);
  }
  return line.cp ?? 0;
}

/** Lichess win-probability model: 0..100 for White. */
export function winPercent(cpWhite: number): number {
  const cp = Math.max(-1000, Math.min(1000, cpWhite));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

export function moveAccuracy(winBefore: number, winAfter: number): number {
  const diff = Math.max(0, winBefore - winAfter);
  const acc = 103.1668 * Math.exp(-0.04354 * diff) - 3.1669;
  return Math.max(0, Math.min(100, acc));
}

export function gameAccuracy(accs: number[]): number {
  if (accs.length === 0) return 100;
  const mean = accs.reduce((a, b) => a + b, 0) / accs.length;
  const harmonic = accs.length / accs.reduce((a, b) => a + 1 / Math.max(1, b), 0);
  return (mean + harmonic) / 2;
}

export type ClassifyInput = {
  /** Win % for the mover before the move, assuming best play */
  winBest: number;
  /** Win % for the mover after the played move */
  winAfter: number;
  /** Win % for the mover with the second-best engine move (if any) */
  winSecond: number | null;
  playedIsBest: boolean;
  legalMoves: number;
  /** Material the mover gives up along the engine line after the move */
  sacrifice: number;
  /** Whether the opponent's previous move was a mistake that handed over a chance */
  opponentErred: boolean;
};

export function classify(i: ClassifyInput): MoveClass {
  if (i.legalMoves === 1) return "forced";
  const loss = Math.max(0, i.winBest - i.winAfter);

  const nearBest = i.playedIsBest || loss < 2;
  if (nearBest && i.sacrifice >= 2 && i.winAfter >= 50 && i.winBest < 97) return "brilliant";
  if (
    nearBest &&
    i.winSecond !== null &&
    i.winBest - i.winSecond >= 15 &&
    i.winAfter >= 40 &&
    i.winBest < 97
  )
    return "great";
  if (i.playedIsBest || loss < 1) return "best";
  if (loss < 3) return "excellent";
  if (loss < 6) return "good";
  if (i.opponentErred && i.winBest >= 70 && loss >= 10 && i.winAfter < 65) return "miss";
  if (loss < 12) return "inaccuracy";
  if (loss < 22) return "mistake";
  return "blunder";
}
