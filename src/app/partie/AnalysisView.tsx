"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Board } from "@/components/Board";
import { EvalBar } from "@/components/EvalBar";
import { EvalGraph } from "@/components/EvalGraph";
import { db, getSetting, type AnalysisRecord, type ExplanationRecord, type GameRecord, type MoveAnalysis } from "@/lib/db";
import { analyzeGame, ANALYSIS_VERSION, movesFromPgn, type DepthKey } from "@/lib/analyze";
import { CLASS_INFO, type MoveClass } from "@/lib/classify";
import { explainGame, explainMove, formatEval, moveLabel } from "@/lib/explain";
import { getEngine } from "@/lib/engine";

const SUMMARY_ORDER: MoveClass[] = ["brilliant", "great", "best", "excellent", "good", "inaccuracy", "mistake", "miss", "blunder"];

export function AnalysisView() {
  const id = useSearchParams().get("id") ?? "";
  const game = useLiveQuery(() => db.games.get(id), [id]);
  const analysis = useLiveQuery(() => db.analyses.get(id), [id]);
  const explanation = useLiveQuery(() => db.explanations.get(id), [id]);

  if (game === undefined) return <p className="p-6 text-muted">Lade…</p>;
  if (!game) return <p className="p-6">Partie nicht gefunden.</p>;
  return (
    <Analysis
      game={game}
      analysis={analysis && analysis.version === ANALYSIS_VERSION ? analysis : null}
      explanation={explanation ?? null}
    />
  );
}

function Analysis({
  game,
  analysis,
  explanation,
}: {
  game: GameRecord;
  analysis: AnalysisRecord | null;
  explanation: ExplanationRecord | null;
}) {
  const { start, moves } = useMemo(() => movesFromPgn(game.pgn), [game.pgn]);
  const [ply, setPly] = useState(0);
  const [tab, setTab] = useState<"zug" | "bericht" | "zuege">("bericht");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [moveExplaining, setMoveExplaining] = useState<number | null>(null);
  const orientation = game.userColor === "b" ? "black" : "white";
  const running = useRef(false);

  const total = moves.length;
  const go = useCallback((p: number) => setPly(Math.max(0, Math.min(total, p))), [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(ply - 1);
      if (e.key === "ArrowRight") go(ply + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ply, go]);

  useEffect(() => () => getEngine().cancelAll(), []);

  const requestExplanation = useCallback(
    async (a: AnalysisRecord) => {
      setExplaining(true);
      setError(null);
      try {
        await explainGame(game, a);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setExplaining(false);
      }
    },
    [game],
  );

  const run = async () => {
    if (running.current) return;
    running.current = true;
    setError(null);
    try {
      const depth = ((await getSetting("depth")) ?? "normal") as DepthKey;
      const a = await analyzeGame(game.id, game.pgn, depth, (done, t) => setProgress({ done, total: t }));
      setProgress(null);
      setTab("bericht");
      void requestExplanation(a);
    } catch (e) {
      if ((e as Error).message !== "abgebrochen") setError((e as Error).message);
      setProgress(null);
    } finally {
      running.current = false;
    }
  };

  const current: MoveAnalysis | undefined = analysis?.moves[ply - 1];
  const fen = ply === 0 ? start : moves[ply - 1].after;
  const lastMove = ply > 0 ? moves[ply - 1] : null;
  const cp = ply === 0 ? (analysis?.startEval ?? 0) : (current?.evalAfter ?? 0);

  const showBest =
    current && current.bestUci && current.bestUci !== current.uci && !["best", "forced", "brilliant", "great"].includes(current.cls);
  const arrows = showBest
    ? [{ startSquare: current!.bestUci!.slice(0, 2), endSquare: current!.bestUci!.slice(2, 4), color: "rgba(129,182,76,0.85)" }]
    : [];

  const touchX = useRef<number | null>(null);

  return (
    <div className="pt-[max(env(safe-area-inset-top),0.5rem)]">
      <div className="flex items-center justify-between px-3 py-2">
        <Link href="/" className="text-sm text-muted">
          ‹ Partien
        </Link>
        <span className="text-sm font-semibold">
          {game.white} – {game.black} <span className="text-muted">{game.result}</span>
        </span>
        <span className="w-14" />
      </div>

      <PlayerRow
        name={orientation === "white" ? game.black : game.white}
        elo={orientation === "white" ? game.blackElo : game.whiteElo}
        accuracy={analysis ? (orientation === "white" ? analysis.accuracy.b : analysis.accuracy.w) : null}
      />
      <div className="flex gap-1.5 px-2">
        <EvalBar cp={cp} orientation={orientation} />
        <div className="min-w-0 flex-1">
          <Board
            fen={fen}
            orientation={orientation}
            arrows={arrows}
            highlight={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
            badge={
              current && lastMove
                ? { square: lastMove.to, symbol: CLASS_INFO[current.cls].symbol, color: CLASS_INFO[current.cls].color }
                : null
            }
          />
        </div>
      </div>
      <PlayerRow
        name={orientation === "white" ? game.white : game.black}
        elo={orientation === "white" ? game.whiteElo : game.blackElo}
        accuracy={analysis ? (orientation === "white" ? analysis.accuracy.w : analysis.accuracy.b) : null}
      />

      <div className="mt-1 flex gap-1 px-2">
        {[
          ["⏮", 0],
          ["◀", ply - 1],
          ["▶", ply + 1],
          ["⏭", total],
        ].map(([label, target]) => (
          <button
            key={label as string}
            onClick={() => {
              go(target as number);
              if (analysis) setTab("zug");
            }}
            className="flex-1 rounded-lg bg-panel-2 py-3 text-lg active:bg-line"
          >
            {label}
          </button>
        ))}
      </div>

      <div
        className="px-3 pt-3"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go(ply + (dx < 0 ? 1 : -1));
          touchX.current = null;
        }}
      >
        {!analysis && (
          <div className="rounded-xl bg-panel p-4">
            {progress ? (
              <>
                <p className="mb-2 text-sm text-muted">
                  Stockfish analysiert Stellung {progress.done} von {progress.total}…
                </p>
                <div className="h-2 overflow-hidden rounded bg-bg">
                  <div className="h-full bg-accent transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">
                  {total} Halbzüge. Die Analyse läuft direkt auf deinem Gerät und dauert etwa {Math.ceil((total * 1.5) / 60)}{" "}
                  Minute(n).
                </p>
                <button onClick={run} className="mt-3 w-full rounded-xl bg-accent py-3 text-lg font-bold text-white">
                  Partie analysieren
                </button>
              </>
            )}
          </div>
        )}

        {error && <p className="mt-2 rounded-lg bg-[#3a2220] p-3 text-sm text-[#ff9c90]">{error}</p>}

        {analysis && (
          <>
            <div className="mb-3 flex rounded-lg bg-panel p-1 text-sm font-semibold">
              {(
                [
                  ["bericht", "Bericht"],
                  ["zug", "Zug"],
                  ["zuege", "Züge"],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`flex-1 rounded-md py-2 ${tab === k ? "bg-panel-2 text-text" : "text-muted"}`}
                >
                  {l}
                </button>
              ))}
            </div>

            {tab === "bericht" && (
              <Report
                game={game}
                analysis={analysis}
                summary={explanation?.summary}
                lessons={explanation?.lessons}
                explaining={explaining}
                onExplain={() => requestExplanation(analysis)}
                onSelect={(p) => {
                  go(p);
                  setTab("zug");
                }}
                ply={ply}
              />
            )}

            {tab === "zug" && (
              <MoveCard
                ply={ply}
                move={current}
                text={current ? explanation?.moves[current.ply] : undefined}
                loading={moveExplaining === ply || (explaining && !!current && !explanation?.moves[current.ply])}
                onExplain={async () => {
                  if (!current) return;
                  setMoveExplaining(ply);
                  setError(null);
                  try {
                    await explainMove(game, analysis, current);
                  } catch (e) {
                    setError((e as Error).message);
                  } finally {
                    setMoveExplaining(null);
                  }
                }}
                fen={fen}
                opponentBestLine={current?.replyLineSan}
              />
            )}

            {tab === "zuege" && (
              <MoveList
                moves={analysis.moves}
                ply={ply}
                onSelect={(p) => {
                  go(p);
                  setTab("zug");
                }}
              />
            )}

            <div className="mt-3">
              <EvalGraph start={analysis.startEval} moves={analysis.moves} ply={ply} onSelect={go} />
            </div>

            <div className="mt-3 flex gap-2 pb-4">
              <Link
                href={`/brett?fen=${encodeURIComponent(fen)}`}
                className="flex-1 rounded-lg bg-panel-2 py-3 text-center text-sm font-semibold"
              >
                Stellung ausprobieren
              </Link>
              <button
                onClick={async () => {
                  await db.analyses.delete(game.id);
                  await db.explanations.delete(game.id);
                }}
                className="rounded-lg bg-panel-2 px-4 py-3 text-sm text-muted"
              >
                Neu analysieren
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function PlayerRow({ name, elo, accuracy }: { name: string; elo?: number; accuracy: number | null }) {
  return (
    <div className="flex items-center justify-between px-3 py-1.5 text-sm">
      <span className="font-semibold">
        {name} {elo ? <span className="font-normal text-muted">({elo})</span> : null}
      </span>
      {accuracy !== null && (
        <span className="rounded bg-panel-2 px-2 py-0.5 font-mono text-xs">{accuracy.toFixed(1)}%</span>
      )}
    </div>
  );
}

function ClassPill({ cls }: { cls: MoveClass }) {
  const info = CLASS_INFO[cls];
  return (
    <span
      className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white"
      style={{ background: info.color }}
    >
      {info.symbol}
    </span>
  );
}

function Report({
  game,
  analysis,
  summary,
  lessons,
  explaining,
  onExplain,
  onSelect,
  ply,
}: {
  game: GameRecord;
  analysis: AnalysisRecord;
  summary?: string;
  lessons?: string[];
  explaining: boolean;
  onExplain: () => void;
  onSelect: (ply: number) => void;
  ply: number;
}) {
  const counts = (color: "w" | "b") => {
    const c: Partial<Record<MoveClass, number>> = {};
    for (const m of analysis.moves) if (m.color === color) c[m.cls] = (c[m.cls] ?? 0) + 1;
    return c;
  };
  const w = counts("w");
  const b = counts("b");
  const userColor = game.userColor ?? "w";
  const highlights = analysis.moves.filter(
    (m) => m.color === userColor && ["brilliant", "great", "mistake", "miss", "blunder"].includes(m.cls),
  );

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-panel p-4">
        <div className="mb-3 flex justify-between text-center">
          <div>
            <div className="text-xs text-muted">{game.white}</div>
            <div className="text-2xl font-bold">{analysis.accuracy.w.toFixed(1)}</div>
          </div>
          <div className="self-center text-xs text-muted">Genauigkeit</div>
          <div>
            <div className="text-xs text-muted">{game.black}</div>
            <div className="text-2xl font-bold">{analysis.accuracy.b.toFixed(1)}</div>
          </div>
        </div>
        <table className="w-full text-sm">
          <tbody>
            {SUMMARY_ORDER.map((cls) => (
              <tr key={cls} className="border-t border-line/50">
                <td className="py-1 text-center font-mono">{w[cls] ?? 0}</td>
                <td className="py-1">
                  <div className="flex items-center justify-center gap-2">
                    <ClassPill cls={cls} /> {CLASS_INFO[cls].label}
                  </div>
                </td>
                <td className="py-1 text-center font-mono">{b[cls] ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl bg-panel p-4">
        <h3 className="mb-2 font-bold">Trainer-Fazit</h3>
        {summary ? (
          <>
            <p className="text-sm leading-relaxed">{summary}</p>
            {lessons && lessons.length > 0 && (
              <>
                <h4 className="mt-3 mb-1 text-sm font-semibold text-accent">Darauf achtest du nächstes Mal</h4>
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {lessons.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ol>
              </>
            )}
          </>
        ) : explaining ? (
          <p className="animate-pulse text-sm text-muted">Gemini schreibt die Erklärungen…</p>
        ) : (
          <button onClick={onExplain} className="w-full rounded-lg bg-accent py-2.5 font-semibold text-white">
            Erklärungen erstellen
          </button>
        )}
      </div>

      {highlights.length > 0 && (
        <div className="rounded-xl bg-panel p-4">
          <h3 className="mb-2 font-bold">Deine wichtigsten Momente</h3>
          <div className="flex flex-wrap gap-2">
            {highlights.map((m) => (
              <button
                key={m.ply}
                onClick={() => onSelect(m.ply)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm ${m.ply === ply ? "bg-line" : "bg-panel-2"}`}
              >
                <ClassPill cls={m.cls} /> {moveLabel(m.ply)} {m.san}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MoveCard({
  ply,
  move,
  text,
  loading,
  onExplain,
  opponentBestLine,
}: {
  ply: number;
  move?: MoveAnalysis;
  text?: { text: string; tip?: string };
  loading: boolean;
  onExplain: () => void;
  fen: string;
  opponentBestLine?: string[];
}) {
  if (ply === 0 || !move) {
    return <p className="rounded-xl bg-panel p-4 text-sm text-muted">Ausgangsstellung. Tippe auf ▶ oder wische, um durch die Partie zu gehen.</p>;
  }
  const info = CLASS_INFO[move.cls];
  const isGood = ["brilliant", "great", "best", "excellent", "good", "forced"].includes(move.cls);
  return (
    <div className="rounded-xl bg-panel p-4">
      <div className="flex items-center gap-2">
        <ClassPill cls={move.cls} />
        <span className="font-bold" style={{ color: info.color }}>
          {moveLabel(move.ply)} {move.san}: {info.label}
        </span>
        <span className="ml-auto font-mono text-sm text-muted">{formatEval(move.evalAfter)}</span>
      </div>

      {!isGood && move.bestSan && (
        <p className="mt-2 text-sm">
          Besser war <span className="font-bold text-accent">{move.bestSan}</span>
          {move.bestLineSan.length > 1 && <span className="text-muted"> ({move.bestLineSan.join(" ")})</span>}
        </p>
      )}
      {isGood && move.cls !== "best" && move.bestSan && move.bestSan !== move.san && (
        <p className="mt-2 text-sm text-muted">Engine-Zug: {move.bestSan}</p>
      )}
      {opponentBestLine && opponentBestLine.length > 0 && (
        <p className="mt-1 text-xs text-muted">Danach erwartet: {opponentBestLine.join(" ")}</p>
      )}

      {text ? (
        <div className="mt-3 space-y-2 text-sm leading-relaxed">
          <p>{text.text}</p>
          {text.tip && (
            <p className="rounded-lg bg-panel-2 p-2.5">
              <span className="font-semibold text-gold">Tipp: </span>
              {text.tip}
            </p>
          )}
        </div>
      ) : loading ? (
        <p className="mt-3 animate-pulse text-sm text-muted">Erklärung wird geschrieben…</p>
      ) : (
        <button onClick={onExplain} className="mt-3 w-full rounded-lg bg-panel-2 py-2.5 text-sm font-semibold">
          Warum? Erklär mir den Zug
        </button>
      )}
    </div>
  );
}

function MoveList({ moves, ply, onSelect }: { moves: MoveAnalysis[]; ply: number; onSelect: (p: number) => void }) {
  const rows: [MoveAnalysis, MoveAnalysis | undefined][] = [];
  for (let i = 0; i < moves.length; i += 2) rows.push([moves[i], moves[i + 1]]);
  const cell = (m?: MoveAnalysis) =>
    m ? (
      <button
        onClick={() => onSelect(m.ply)}
        className={`flex flex-1 items-center gap-1.5 rounded px-2 py-1.5 text-left ${m.ply === ply ? "bg-line" : ""}`}
      >
        <ClassPill cls={m.cls} />
        <span className="font-mono">{m.san}</span>
      </button>
    ) : (
      <span className="flex-1" />
    );
  return (
    <div className="max-h-80 overflow-y-auto rounded-xl bg-panel p-2 text-sm">
      {rows.map(([w, b], i) => (
        <div key={i} className="flex items-center gap-1">
          <span className="w-8 text-right text-muted">{i + 1}.</span>
          {cell(w)}
          {cell(b)}
        </div>
      ))}
    </div>
  );
}
