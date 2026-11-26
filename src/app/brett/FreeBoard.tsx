"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "@/components/Board";
import { EvalBar } from "@/components/EvalBar";
import { getEngine, type EngineLine } from "@/lib/engine";
import { lineToCp } from "@/lib/classify";
import { formatEval } from "@/lib/explain";
import { uciToSanLine } from "@/lib/analyze";

export function FreeBoard() {
  const initial = useSearchParams().get("fen") ?? new Chess().fen();
  const [history, setHistory] = useState<string[]>([initial]);
  const [orientation, setOrientation] = useState<"white" | "black">(initial.split(" ")[1] === "b" ? "black" : "white");
  const [result, setResult] = useState<{ fen: string; lines: EngineLine[] }>({ fen: "", lines: [] });
  const [engineOn, setEngineOn] = useState(true);
  const fen = history[history.length - 1];
  const lastMove = useMemo(() => {
    if (history.length < 2) return null;
    const prev = new Chess(history[history.length - 2]);
    const next = history[history.length - 1].split(" ")[0];
    return prev.moves({ verbose: true }).find((m) => m.after.split(" ")[0] === next) ?? null;
  }, [history]);

  useEffect(() => {
    if (!engineOn) return;
    const engine = getEngine();
    engine.cancelAll();
    if (new Chess(fen).isGameOver()) return;
    let alive = true;
    engine
      .analyse(fen, { depth: 20, movetime: 6000, multiPv: 3, onInfo: (l) => alive && setResult({ fen, lines: [...l] }) })
      .then((r) => alive && setResult({ fen, lines: r.lines }))
      .catch(() => {});
    return () => {
      alive = false;
      engine.cancelAll();
    };
  }, [fen, engineOn]);

  const onMove = (from: string, to: string, promotion?: string) => {
    const chess = new Chess(fen);
    try {
      chess.move({ from, to, promotion });
    } catch {
      return false;
    }
    setHistory((h) => [...h, chess.fen()]);
    return true;
  };

  const lines = result.fen === fen ? result.lines : [];
  const cp = lineToCp(lines[0]);
  const best = lines[0]?.pv[0];
  const status = new Chess(fen);

  return (
    <div className="pt-[max(env(safe-area-inset-top),0.75rem)]">
      <h1 className="px-4 pb-2 text-2xl font-bold">Analysebrett</h1>
      <div className="flex gap-1.5 px-2">
        {engineOn && <EvalBar cp={cp} orientation={orientation} />}
        <div className="min-w-0 flex-1">
          <Board
            id="free"
            fen={fen}
            orientation={orientation}
            onMove={onMove}
            highlight={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
            arrows={
              engineOn && best
                ? [{ startSquare: best.slice(0, 2), endSquare: best.slice(2, 4), color: "rgba(129,182,76,0.75)" }]
                : []
            }
          />
        </div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1 px-2 text-sm">
        <button onClick={() => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))} className="rounded-lg bg-panel-2 py-3">
          ↶ Zurück
        </button>
        <button onClick={() => setHistory([initial])} className="rounded-lg bg-panel-2 py-3">
          Reset
        </button>
        <button onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))} className="rounded-lg bg-panel-2 py-3">
          Drehen
        </button>
        <button onClick={() => setEngineOn((v) => !v)} className={`rounded-lg py-3 ${engineOn ? "bg-accent text-white" : "bg-panel-2"}`}>
          Engine
        </button>
      </div>

      <div className="mt-3 space-y-1.5 px-3">
        {status.isCheckmate() && <p className="rounded-lg bg-panel p-3 font-semibold">Schachmatt.</p>}
        {status.isDraw() && <p className="rounded-lg bg-panel p-3 font-semibold">Remis.</p>}
        {engineOn &&
          lines.map((l, i) => (
            <div key={i} className="flex gap-2 rounded-lg bg-panel p-2.5 text-sm">
              <span className="w-14 shrink-0 font-mono font-bold">{formatEval(lineToCp(l))}</span>
              <span className="truncate font-mono text-muted">{uciToSanLine(fen, l.pv, 8).join(" ")}</span>
            </div>
          ))}
        {engineOn && lines[0] && <p className="text-right text-xs text-muted">Tiefe {lines[0].depth}</p>}
      </div>
    </div>
  );
}
