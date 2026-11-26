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
import { explainGame, explainMove, formatEval } from "@/lib/explain";
import { getEngine } from "@/lib/engine";
import { BoardLayout, Button, IconButton, PageHeader, Panel, ProgressBar } from "@/components/ui";
import { ClassIcon } from "@/components/ClassIcon";
import { IconChevronLeft, IconChevronRight, IconFirst, IconLast, IconSpark } from "@/components/icons";

const SUMMARY_ORDER: MoveClass[] = ["brilliant", "great", "best", "excellent", "good", "inaccuracy", "mistake", "miss", "blunder"];

export function AnalysisView() {
  const id = useSearchParams().get("id") ?? "";
  const game = useLiveQuery(() => db.games.get(id), [id]);
  const analysis = useLiveQuery(() => db.analyses.get(id), [id]);
  const explanation = useLiveQuery(() => db.explanations.get(id), [id]);

  if (game === undefined) return <p className="safe-top text-muted">Lade...</p>;
  if (!game) return <p className="safe-top">Partie nicht gefunden.</p>;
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
    ? [{ startSquare: current!.bestUci!.slice(0, 2), endSquare: current!.bestUci!.slice(2, 4), color: "rgba(255,107,53,0.85)" }]
    : [];

  const touchX = useRef<number | null>(null);
  const topIsBlack = orientation === "white";
  const nav = (
    <div className="mt-3 grid grid-cols-4 gap-2">
      {(
        [
          ["Zum Anfang", 0, IconFirst],
          ["Zug zurück", ply - 1, IconChevronLeft],
          ["Nächster Zug", ply + 1, IconChevronRight],
          ["Zum Ende", total, IconLast],
        ] as const
      ).map(([label, target, Icon]) => (
        <IconButton
          key={label}
          label={label}
          onClick={() => {
            go(target);
          }}
        >
          <Icon />
        </IconButton>
      ))}
    </div>
  );

  return (
    <div>
      <PageHeader
        title={`${game.white} gegen ${game.black}`}
        subtitle={game.result}
        back={{ href: "/", label: "Partien" }}
      />
      <BoardLayout
        board={
          <div
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 60) go(ply + (dx < 0 ? 1 : -1));
              touchX.current = null;
            }}
          >
            <PlayerRow
              name={topIsBlack ? game.black : game.white}
              elo={topIsBlack ? game.blackElo : game.whiteElo}
              accuracy={analysis ? (topIsBlack ? analysis.accuracy.b : analysis.accuracy.w) : null}
            />
            <div className="flex gap-2">
              <EvalBar cp={cp} orientation={orientation} />
              <div className="min-w-0 flex-1">
                <Board
                  fen={fen}
                  orientation={orientation}
                  arrows={arrows}
                  highlight={lastMove ? { from: lastMove.from, to: lastMove.to } : null}
                  badge={current && lastMove ? { square: lastMove.to, cls: current.cls } : null}
                />
              </div>
            </div>
            <PlayerRow
              name={topIsBlack ? game.white : game.black}
              elo={topIsBlack ? game.whiteElo : game.blackElo}
              accuracy={analysis ? (topIsBlack ? analysis.accuracy.w : analysis.accuracy.b) : null}
            />
            {nav}
          </div>
        }
        panel={
          <div className="space-y-3">
            {!analysis && (
              <Panel className="p-5">
                {progress ? (
                  <>
                    <p className="text-[17px] font-semibold">Analysiere...</p>
                    <p className="tabular mb-3 font-mono text-[14px] text-muted">
                      {progress.done}/{progress.total}
                    </p>
                    <ProgressBar value={progress.done / progress.total} />
                  </>
                ) : (
                  <>
                    <Button variant="primary" size="lg" onClick={run} className="w-full">
                      Partie analysieren
                    </Button>
                  </>
                )}
              </Panel>
            )}

            {error && <Panel className="p-4 text-[15px] text-bad">{error}</Panel>}

            {analysis && (
              <>
                {ply === 0 ? (
                  <Report
                    game={game}
                    analysis={analysis}
                    summary={explanation?.summary}
                    explaining={explaining}
                    onExplain={() => requestExplanation(analysis)}
                  />
                ) : (
                  <MoveCard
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
                  />
                )}

                <MoveList moves={analysis.moves} ply={ply} onSelect={go} />

                <EvalGraph start={analysis.startEval} moves={analysis.moves} ply={ply} onSelect={go} />

                <Link
                  href={`/brett?fen=${encodeURIComponent(fen)}`}
                  className="flex h-11 items-center justify-center rounded-xl bg-surface text-[15px] font-semibold hover:bg-surface-2"
                >
                  Stellung ausprobieren
                </Link>
              </>
            )}
          </div>
        }
      />
    </div>
  );
}

function PlayerRow({ name, elo, accuracy }: { name: string; elo?: number; accuracy: number | null }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">
        {name} {elo ? <span className="tabular font-normal text-muted">{elo}</span> : null}
      </p>
      {accuracy !== null && (
        <span className="tabular rounded-lg bg-surface px-2 py-0.5 font-mono text-[13px]">{accuracy.toFixed(1)}</span>
      )}
    </div>
  );
}

function Report({
  game,
  analysis,
  summary,
  explaining,
  onExplain,
}: {
  game: GameRecord;
  analysis: AnalysisRecord;
  summary?: string;
  explaining: boolean;
  onExplain: () => void;
}) {
  const counts = (color: "w" | "b") => {
    const c: Partial<Record<MoveClass, number>> = {};
    for (const m of analysis.moves) if (m.color === color) c[m.cls] = (c[m.cls] ?? 0) + 1;
    return c;
  };
  const w = counts("w");
  const b = counts("b");

  return (
    <Panel className="p-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-end text-center">
        <div className="min-w-0">
          <p className="truncate text-[13px] text-muted">{game.white}</p>
          <p className="tabular font-mono text-[28px] font-semibold">{analysis.accuracy.w.toFixed(1)}</p>
        </div>
        <p className="pb-2.5 text-[13px] text-muted">Genauigkeit</p>
        <div className="min-w-0">
          <p className="truncate text-[13px] text-muted">{game.black}</p>
          <p className="tabular font-mono text-[28px] font-semibold">{analysis.accuracy.b.toFixed(1)}</p>
        </div>
      </div>

      <table className="mt-3 w-full text-[14px]">
        <tbody>
          {SUMMARY_ORDER.map((cls) => (
            <tr key={cls} className="border-t border-line">
              <td className="tabular w-10 py-1.5 text-center font-mono">{w[cls] ?? 0}</td>
              <td className="py-1.5">
                <div className="flex items-center gap-2.5 pl-4">
                  <ClassIcon cls={cls} size={20} /> {CLASS_INFO[cls].label}
                </div>
              </td>
              <td className="tabular w-10 py-1.5 text-center font-mono">{b[cls] ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 border-t border-line pt-4">
        {summary ? (
          <p className="text-[15px] leading-relaxed">{summary}</p>
        ) : explaining ? (
          <p className="animate-pulse text-[15px] text-muted">Fazit wird geschrieben...</p>
        ) : (
          <Button variant="primary" onClick={onExplain} className="w-full">
            <IconSpark size={18} /> Fazit schreiben
          </Button>
        )}
      </div>
    </Panel>
  );
}

const VERDICT: Record<MoveClass, string> = {
  brilliant: "ist brillant",
  great: "ist ein großartiger Zug",
  best: "ist der beste Zug",
  excellent: "ist exzellent",
  good: "ist gut",
  inaccuracy: "ist eine Ungenauigkeit",
  mistake: "ist ein Fehler",
  miss: "verpasst eine Chance",
  blunder: "ist ein Patzer",
  forced: "ist erzwungen",
};

function MoveCard({
  move,
  text,
  loading,
  onExplain,
}: {
  move?: MoveAnalysis;
  text?: { text: string; tip?: string };
  loading: boolean;
  onExplain: () => void;
}) {
  if (!move) return null;
  const isGood = ["brilliant", "great", "best", "excellent", "good", "forced"].includes(move.cls);
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-3">
        <ClassIcon cls={move.cls} size={28} />
        <p className="min-w-0 flex-1 text-[17px] font-semibold">
          <span className="font-mono">{move.san}</span> {VERDICT[move.cls]}
        </p>
        <span className="tabular font-mono text-[14px] text-muted">{formatEval(move.evalAfter)}</span>
      </div>

      {!isGood && move.bestSan && (
        <p className="mt-3 flex items-center gap-2 text-[15px]">
          <ClassIcon cls="best" size={18} />
          <span>
            Besser war <span className="font-mono font-semibold">{move.bestSan}</span>
          </span>
        </p>
      )}

      {text ? (
        <p className="mt-3 border-t border-line pt-3 text-[15px] leading-relaxed">{text.text}</p>
      ) : loading ? (
        <p className="mt-3 animate-pulse text-[15px] text-muted">Wird erklärt...</p>
      ) : (
        <button onClick={onExplain} className="mt-3 flex items-center gap-1.5 text-[14px] font-semibold text-muted hover:text-ink">
          <IconSpark size={16} /> Warum?
        </button>
      )}
    </Panel>
  );
}

function MoveList({ moves, ply, onSelect }: { moves: MoveAnalysis[]; ply: number; onSelect: (p: number) => void }) {
  const rows: [MoveAnalysis, MoveAnalysis | undefined][] = [];
  for (let i = 0; i < moves.length; i += 2) rows.push([moves[i], moves[i + 1]]);
  const cell = (m?: MoveAnalysis) =>
    m ? (
      <button
        onClick={() => onSelect(m.ply)}
        className={`flex flex-1 items-center gap-2 rounded-lg px-2 py-1.5 text-left ${m.ply === ply ? "bg-elevated" : "hover:bg-surface-2"}`}
      >
        <ClassIcon cls={m.cls} size={18} />
        <span className="font-mono">{m.san}</span>
      </button>
    ) : (
      <span className="flex-1" />
    );
  return (
    <Panel className="max-h-72 overflow-y-auto p-2 text-[14px]">
      {rows.map(([w, b], i) => (
        <div key={i} className="flex items-center gap-1">
          <span className="tabular w-8 text-right font-mono text-muted">{i + 1}.</span>
          {cell(w)}
          {cell(b)}
        </div>
      ))}
    </Panel>
  );
}
