"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "@/components/Board";
import { EvalBar } from "@/components/EvalBar";
import { BoardLayout, IconButton, PageHeader, Panel, Toggle } from "@/components/ui";
import { IconFlip, IconRefresh, IconUndo } from "@/components/icons";
import { getEngine, type EngineLine } from "@/lib/engine";
import { lineToCp } from "@/lib/classify";
import { formatEval } from "@/lib/explain";
import { uciToSanLine } from "@/lib/analyze";
import { gameOverOf, MoveList, type Prefs } from "./shared";

export function FreeBoard({
  initialFen,
  prefs,
  setPref,
  onExit,
}: {
  initialFen: string | null;
  prefs: Prefs;
  setPref: <K extends keyof Prefs>(k: K, v: Prefs[K]) => void;
  onExit: () => void;
}) {
  const initial = initialFen ?? new Chess().fen();
  const [history, setHistory] = useState<{ fen: string; san?: string; from?: string; to?: string }[]>([{ fen: initial }]);
  const [orientation, setOrientation] = useState<"white" | "black">(initial.split(" ")[1] === "b" ? "black" : "white");
  const [result, setResult] = useState<{ fen: string; lines: EngineLine[] }>({ fen: "", lines: [] });
  const fen = history[history.length - 1].fen;
  const last = history[history.length - 1];
  const engineOn = prefs.showEval || prefs.showArrow || prefs.showLines;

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
      const m = chess.move({ from, to, promotion });
      setHistory((h) => [...h, { fen: chess.fen(), san: m.san, from: m.from, to: m.to }]);
      return true;
    } catch {
      return false;
    }
  };

  const lines = result.fen === fen ? result.lines : [];
  const cp = lineToCp(lines[0]);
  const best = lines[0]?.pv[0];
  const over = useMemo(() => gameOverOf(new Chess(fen)), [fen]);
  const startPly = useMemo(() => {
    const parts = initial.split(" ");
    return (Number(parts[5] ?? 1) - 1) * 2 + (parts[1] === "b" ? 1 : 0);
  }, [initial]);

  return (
    <div>
      <PageHeader title="Freies Brett" subtitle="Ziehe für beide Seiten." back={{ onClick: onExit, label: "Spielen" }} />
      <BoardLayout
        board={
          <div className="flex gap-2">
            {prefs.showEval && <EvalBar cp={cp} orientation={orientation} />}
            <div className="min-w-0 flex-1">
              <Board
                id="free"
                fen={fen}
                orientation={orientation}
                onMove={onMove}
                highlight={last.from && last.to ? { from: last.from, to: last.to } : null}
                arrows={
                  prefs.showArrow && best
                    ? [{ startSquare: best.slice(0, 2), endSquare: best.slice(2, 4), color: "rgba(255,111,97,0.85)" }]
                    : []
                }
              />
            </div>
          </div>
        }
        panel={
          <div className="space-y-3">
            <div className="flex gap-2">
              <IconButton
                label="Zug zurück"
                onClick={() => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h))}
                disabled={history.length < 2}
              >
                <IconUndo />
              </IconButton>
              <IconButton label="Neu aufbauen" onClick={() => setHistory([{ fen: initial }])}>
                <IconRefresh />
              </IconButton>
              <IconButton label="Brett drehen" onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}>
                <IconFlip />
              </IconButton>
              <div className="flex-1" />
              {lines[0] && engineOn && (
                <span className="tabular self-center font-mono text-[13px] text-muted">Tiefe {lines[0].depth}</span>
              )}
            </div>

            {over && (
              <Panel className="p-4">
                <p className="text-[17px] font-semibold">{over.reason}</p>
                <p className="text-[14px] text-muted">{over.result.replace("1/2", "½")}</p>
              </Panel>
            )}

            {prefs.showLines && lines.length > 0 && (
              <Panel className="divide-y divide-line">
                {lines.map((l, i) => (
                  <div key={i} className="flex gap-3 px-4 py-2.5 text-[14px]">
                    <span className="tabular w-12 shrink-0 font-mono font-semibold">{formatEval(lineToCp(l))}</span>
                    <span className="truncate font-mono text-muted">{uciToSanLine(fen, l.pv, 8).join(" ")}</span>
                  </div>
                ))}
              </Panel>
            )}

            <Panel className="max-h-64 overflow-y-auto p-4">
              <MoveList sans={history.slice(1).map((h) => h.san!)} startPly={startPly} />
            </Panel>

            <Panel className="divide-y divide-line">
              <Toggle label="Bewertungsbalken" checked={prefs.showEval} onChange={(v) => setPref("showEval", v)} />
              <Toggle label="Besten Zug als Pfeil" checked={prefs.showArrow} onChange={(v) => setPref("showArrow", v)} />
              <Toggle label="Engine-Varianten" checked={prefs.showLines} onChange={(v) => setPref("showLines", v)} />
            </Panel>
          </div>
        }
      />
    </div>
  );
}
