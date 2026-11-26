"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Chess } from "chess.js";
import { db, setSetting } from "@/lib/db";

export type Prefs = {
  botLevel: number;
  botColor: "w" | "b" | "random";
  allowHints: boolean;
  allowTakeback: boolean;
  showEval: boolean;
  showArrow: boolean;
  showLines: boolean;
};

const DEFAULTS: Prefs = {
  botLevel: 3,
  botColor: "w",
  allowHints: true,
  allowTakeback: true,
  showEval: true,
  showArrow: true,
  showLines: true,
};

export function usePrefs(): [Prefs | undefined, <K extends keyof Prefs>(k: K, v: Prefs[K]) => void] {
  const prefs = useLiveQuery(async () => {
    const rows = await db.settings.where("key").startsWith("play.").toArray();
    const out: Prefs = { ...DEFAULTS };
    for (const r of rows) {
      const k = r.key.slice(5) as keyof Prefs;
      if (!(k in DEFAULTS)) continue;
      const d = DEFAULTS[k];
      (out as Record<string, unknown>)[k] =
        typeof d === "boolean" ? r.value === "1" : typeof d === "number" ? Number(r.value) : r.value;
    }
    return out;
  }, []);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => {
    void setSetting(`play.${k}`, typeof v === "boolean" ? (v ? "1" : "0") : String(v));
  };
  return [prefs, set];
}

const VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Material balance from White's point of view */
export function materialBalance(fen: string): number {
  let sum = 0;
  for (const ch of fen.split(" ")[0]) {
    const lower = ch.toLowerCase();
    if (!(lower in VALUES)) continue;
    sum += ch === lower ? -VALUES[lower] : VALUES[lower];
  }
  return sum;
}

export function PlayerRow({
  name,
  detail,
  color,
  material,
  active,
}: {
  name: string;
  detail?: string;
  color: "w" | "b";
  material: number;
  active?: boolean;
}) {
  const lead = color === "w" ? material : -material;
  return (
    <div className="flex items-center gap-3 py-2">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg text-[20px] leading-none ${
          color === "w" ? "bg-[#e9eef3] text-[#173f68]" : "bg-[#173f68] text-[#e9eef3] ring-1 ring-line"
        }`}
        aria-hidden
      >
        {color === "w" ? "♔" : "♚"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold">{name}</p>
        {detail && <p className="truncate text-[13px] text-muted">{detail}</p>}
      </div>
      {lead > 0 && <span className="tabular font-mono text-[14px] text-muted">+{lead}</span>}
      {active && <span className="h-2.5 w-2.5 rounded-full bg-coral" aria-label="to move" />}
    </div>
  );
}

export type GameOver = { result: "1-0" | "0-1" | "1/2-1/2"; reason: string } | null;

export function gameOverOf(chess: Chess): GameOver {
  if (chess.isCheckmate()) return { result: chess.turn() === "w" ? "0-1" : "1-0", reason: "Checkmate" };
  if (chess.isStalemate()) return { result: "1/2-1/2", reason: "Stalemate" };
  if (chess.isInsufficientMaterial()) return { result: "1/2-1/2", reason: "Insufficient material" };
  if (chess.isThreefoldRepetition()) return { result: "1/2-1/2", reason: "Threefold repetition" };
  if (chess.isDraw()) return { result: "1/2-1/2", reason: "50-move rule" };
  return null;
}

/** Move list as numbered pairs */
export function MoveList({ sans, startPly = 0 }: { sans: string[]; startPly?: number }) {
  if (sans.length === 0) return <p className="text-[14px] text-muted">No moves yet.</p>;
  const rows: { n: number; w?: string; b?: string }[] = [];
  sans.forEach((san, i) => {
    const ply = startPly + i;
    const n = Math.floor(ply / 2) + 1;
    if (ply % 2 === 0 || rows.length === 0) rows.push({ n, [ply % 2 === 0 ? "w" : "b"]: san });
    else rows[rows.length - 1].b = san;
  });
  return (
    <ol className="tabular grid grid-cols-[2.25rem_1fr_1fr] gap-y-1 font-mono text-[14px]">
      {rows.map((r) => (
        <li key={r.n} className="contents">
          <span className="text-muted">{r.n}.</span>
          <span>{r.w ?? "..."}</span>
          <span>{r.b ?? ""}</span>
        </li>
      ))}
    </ol>
  );
}
