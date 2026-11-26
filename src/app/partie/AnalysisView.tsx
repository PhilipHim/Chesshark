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
import { BoardLayout, Button, IconButton, PageHeader, Panel, ProgressBar, Segmented } from "@/components/ui";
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
    ? [{ startSquare: current!.bestUci!.slice(0, 2), endSquare: current!.bestUci!.slice(2, 4), color: "rgba(255,111,97,0.85)" }]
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
            if (analysis) setTab("zug");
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
        subtitle={[game.result, game.opening].filter(Boolean).join(" · ")}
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
              color={topIsBlack ? "b" : "w"}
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
                  badge={
                    current && lastMove
                      ? { square: lastMove.to, symbol: CLASS_INFO[current.cls].symbol, color: CLASS_INFO[current.cls].color }
                      : null
                  }
                />
              </div>
            </div>
            <PlayerRow
              name={topIsBlack ? game.white : game.black}
              elo={topIsBlack ? game.whiteElo : game.blackElo}
              color={topIsBlack ? "w" : "b"}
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
                    <p className="text-[17px] font-semibold">Stockfish analysiert</p>
                    <p className="tabular mb-3 text-[14px] text-muted">
                      Stellung {progress.done} von {progress.total}
                    </p>
                    <ProgressBar value={progress.done / progress.total} />
                  </>
                ) : (
                  <>
                    <p className="text-[17px] font-semibold">Noch nicht analysiert</p>
                    <p className="mt-1 text-[15px] text-muted">
                      {total} Halbzüge. Die Analyse läuft direkt auf deinem Gerät und dauert etwa{" "}
                      {Math.max(1, Math.ceil((total * 1.5) / 60))} Minute{Math.ceil((total * 1.5) / 60) > 1 ? "n" : ""}.
                    </p>
                    <Button variant="primary" size="lg" onClick={run} className="mt-4 w-full">
                      Partie analysieren
                    </Button>
                  </>
                )}
              </Panel>
            )}

            {error && <Panel className="p-4 text-[15px] text-bad">{error}</Panel>}

            {analysis && (
              <>
                <Segmented
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: "bericht", label: "Bericht" },
                    { value: "zug", label: "Zug" },
                    { value: "zuege", label: "Züge" },
                  ]}
                />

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

                <EvalGraph start={analysis.startEval} moves={analysis.moves} ply={ply} onSelect={go} />

                <div className="flex gap-2">
                  <Link
                    href={`/brett?fen=${encodeURIComponent(fen)}`}
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-surface-2 text-[15px] font-semibold"
                  >
                    Stellung ausprobieren
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={async () => {
                      await db.analyses.delete(game.id);
                      await db.explanations.delete(game.id);
                    }}
                  >
                    Neu analysieren
                  </Button>
                </div>
              </>
            )}
          </div>
        }
      />
    </div>
  );
}

function PlayerRow({
  name,
  elo,
  color,
  accuracy,
}: {
  name: string;
  elo?: number;
  color: "w" | "b";
  accuracy: number | null;
}) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span
        className={`h-6 w-6 shrink-0 rounded-md ${color === "w" ? "bg-[#e9eef3]" : "bg-[#0e2033] ring-1 ring-line"}`}
        aria-hidden
      />
      <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">
        {name} {elo ? <span className="tabular font-normal text-muted">{elo}</span> : null}
      </p>
      {accuracy !== null && (
        <span className="tabular rounded-lg bg-surface-2 px-2 py-0.5 font-mono text-[13px]">{accuracy.toFixed(1)}%</span>
      )}
    </div>
  );
}

function ClassPill({ cls }: { cls: MoveClass }) {
  const info = CLASS_INFO[cls];
  return (
    <span
      className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white"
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
      <Panel className="p-4">
        <h3 className="text-[17px] font-semibold">Trainer-Fazit</h3>
        {summary ? (
          <>
            <p className="mt-2 text-[15px] leading-relaxed">{summary}</p>
            {lessons && lessons.length > 0 && (
              <>
                <h4 className="mt-4 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Darauf achtest du nächstes Mal
                </h4>
                <ol className="mt-2 space-y-2 text-[15px] leading-snug">
                  {lessons.map((l, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="tabular w-4 shrink-0 font-mono text-[13px] leading-[1.4rem] text-muted">{i + 1}</span>
                      <span>{l}</span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </>
        ) : explaining ? (
          <p className="mt-2 animate-pulse text-[15px] text-muted">Gemini schreibt die Erklärungen...</p>
        ) : (
          <Button variant="primary" onClick={onExplain} className="mt-3 w-full">
            <IconSpark size={18} /> Erklärungen erstellen
          </Button>
        )}
      </Panel>

      {highlights.length > 0 && (
        <Panel className="p-4">
          <h3 className="mb-3 text-[17px] font-semibold">Deine wichtigsten Momente</h3>
          <div className="flex flex-wrap gap-2">
            {highlights.map((m) => (
              <button
                key={m.ply}
                onClick={() => onSelect(m.ply)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[14px] ${
                  m.ply === ply ? "bg-elevated" : "bg-surface-2"
                }`}
              >
                <ClassPill cls={m.cls} /> {moveLabel(m.ply)} {m.san}
              </button>
            ))}
          </div>
        </Panel>
      )}

      <Panel className="p-4">
        <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-end text-center">
          <div className="min-w-0">
            <p className="truncate text-[13px] text-muted">{game.white}</p>
            <p className="tabular font-mono text-[26px] font-semibold">{analysis.accuracy.w.toFixed(1)}</p>
          </div>
          <p className="pb-2 text-[13px] text-muted">Genauigkeit</p>
          <div className="min-w-0">
            <p className="truncate text-[13px] text-muted">{game.black}</p>
            <p className="tabular font-mono text-[26px] font-semibold">{analysis.accuracy.b.toFixed(1)}</p>
          </div>
        </div>
        <table className="w-full text-[14px]">
          <tbody>
            {SUMMARY_ORDER.map((cls) => (
              <tr key={cls} className="border-t border-line">
                <td className="tabular w-12 py-1.5 text-center font-mono">{w[cls] ?? 0}</td>
                <td className="py-1.5">
                  <div className="flex items-center justify-center gap-2">
                    <ClassPill cls={cls} /> {CLASS_INFO[cls].label}
                  </div>
                </td>
                <td className="tabular w-12 py-1.5 text-center font-mono">{b[cls] ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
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
    return (
      <Panel className="p-4 text-[15px] text-muted">
        Ausgangsstellung. Mit den Pfeilen, den Pfeiltasten oder per Wischen gehst du durch die Partie.
      </Panel>
    );
  }
  const info = CLASS_INFO[move.cls];
  const isGood = ["brilliant", "great", "best", "excellent", "good", "forced"].includes(move.cls);
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-2.5">
        <ClassPill cls={move.cls} />
        <p className="font-semibold">
          <span className="font-mono">
            {moveLabel(move.ply)} {move.san}
          </span>{" "}
          <span style={{ color: info.color }}>{info.label}</span>
        </p>
        <span className="tabular ml-auto font-mono text-[14px] text-muted">{formatEval(move.evalAfter)}</span>
      </div>

      {!isGood && move.bestSan && (
        <p className="mt-3 text-[15px]">
          Besser war <span className="font-mono font-semibold">{move.bestSan}</span>
          {move.bestLineSan.length > 1 && (
            <span className="font-mono text-[13px] text-muted"> {move.bestLineSan.join(" ")}</span>
          )}
        </p>
      )}
      {isGood && move.cls !== "best" && move.bestSan && move.bestSan !== move.san && (
        <p className="mt-3 text-[14px] text-muted">
          Engine-Zug: <span className="font-mono">{move.bestSan}</span>
        </p>
      )}
      {opponentBestLine && opponentBestLine.length > 0 && (
        <p className="mt-1 text-[13px] text-muted">
          Danach erwartet: <span className="font-mono">{opponentBestLine.join(" ")}</span>
        </p>
      )}

      {text ? (
        <div className="mt-4 border-t border-line pt-4 text-[15px] leading-relaxed">
          <p>{text.text}</p>
          {text.tip && (
            <p className="mt-3 text-muted">
              <span className="font-semibold text-ink">Tipp. </span>
              {text.tip}
            </p>
          )}
        </div>
      ) : loading ? (
        <p className="mt-4 animate-pulse text-[15px] text-muted">Erklärung wird geschrieben...</p>
      ) : (
        <Button onClick={onExplain} className="mt-4 w-full">
          <IconSpark size={18} /> Warum? Erklär mir den Zug
        </Button>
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
        className={`flex flex-1 items-center gap-1.5 rounded-lg px-2 py-1.5 text-left ${m.ply === ply ? "bg-elevated" : "hover:bg-surface-2"}`}
      >
        <ClassPill cls={m.cls} />
        <span className="font-mono">{m.san}</span>
      </button>
    ) : (
      <span className="flex-1" />
    );
  return (
    <Panel className="max-h-96 overflow-y-auto p-2 text-[14px]">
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
