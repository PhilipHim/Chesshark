"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PuzzleSolver, type PuzzleResult } from "@/components/PuzzleSolver";
import { db } from "@/lib/db";
import {
  dailyPuzzle,
  getPuzzleRating,
  getStreak,
  levelFor,
  LEVELS,
  nextPuzzle,
  recordAttempt,
  THEMES,
  type Puzzle,
} from "@/lib/puzzles";
import { explainPuzzle } from "@/lib/explain";
import { uciToSanLine } from "@/lib/analyze";

type Mode = { kind: "rated"; theme?: string } | { kind: "daily" } | { kind: "mistakes" };

async function mistakePuzzles(): Promise<Puzzle[]> {
  const [games, analyses] = await Promise.all([db.games.toArray(), db.analyses.toArray()]);
  const colorOf = new Map(games.map((g) => [g.id, g.userColor]));
  const out: Puzzle[] = [];
  for (const a of analyses) {
    const color = colorOf.get(a.gameId);
    for (const m of a.moves) {
      if (color && m.color !== color) continue;
      if (!["mistake", "blunder", "miss"].includes(m.cls) || !m.bestUci || m.winBefore < 60) continue;
      out.push({
        id: `own-${a.gameId}-${m.ply}`,
        fen: m.fenBefore,
        moves: [m.bestUci],
        rating: 0,
        themes: "",
        source: "own",
        title: `Aus deiner Partie, Zug ${Math.ceil(m.ply / 2)}: du hast ${m.san} gespielt`,
      });
    }
  }
  return out.sort(() => Math.random() - 0.5);
}

export default function PuzzlesPage() {
  const [rating, setRating] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [result, setResult] = useState<{ r: PuzzleResult; delta: number } | null>(null);
  const [why, setWhy] = useState<{ text: string; tip?: string } | null>(null);
  const [whyLoading, setWhyLoading] = useState(false);
  const [queue, setQueue] = useState<Puzzle[]>([]);
  const [error, setError] = useState<string | null>(null);
  const solvedToday = useLiveQuery(
    () => db.puzzleAttempts.where("at").above(new Date(new Date().toDateString()).getTime()).count(),
    [],
  );

  const refresh = useCallback(() => {
    return Promise.all([getPuzzleRating(), getStreak()]).then(([r, s]) => {
      setRating(r);
      setStreak(s);
    });
  }, []);
  useEffect(() => {
    let alive = true;
    Promise.all([getPuzzleRating(), getStreak()]).then(([r, s]) => {
      if (!alive) return;
      setRating(r);
      setStreak(s);
    });
    return () => {
      alive = false;
    };
  }, []);

  const load = async (m: Mode, q = queue) => {
    setMode(m);
    setResult(null);
    setWhy(null);
    setError(null);
    if (m.kind === "daily") {
      const p = await dailyPuzzle();
      if (!p) setError("Das tägliche Puzzle von chess.com konnte nicht geladen werden.");
      setPuzzle(p);
    } else if (m.kind === "mistakes") {
      const list = q.length ? q : await mistakePuzzles();
      if (!list.length) {
        setError("Noch keine Fehler gefunden. Analysiere zuerst ein paar Partien.");
        setPuzzle(null);
        return;
      }
      setPuzzle(list[0]);
      setQueue(list.slice(1));
    } else {
      setPuzzle(await nextPuzzle({ theme: m.theme }));
    }
  };

  const onFinish = async (r: PuzzleResult) => {
    if (!puzzle) return;
    const res = await recordAttempt(puzzle, r === "solved");
    setResult({ r, delta: res.delta });
    void refresh();
  };

  const askWhy = async () => {
    if (!puzzle) return;
    setWhyLoading(true);
    try {
      setWhy(await explainPuzzle(puzzle.fen, uciToSanLine(puzzle.fen, puzzle.moves, 12), puzzle.themes));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setWhyLoading(false);
    }
  };

  if (mode && (puzzle || error)) {
    return (
      <div className="safe-top px-3">
        <div className="mb-2 flex items-center justify-between">
          <button onClick={() => { setMode(null); setPuzzle(null); }} className="text-sm text-muted">
            ‹ Übersicht
          </button>
          <span className="text-sm font-semibold">
            {mode.kind === "daily" ? "Tägliches Puzzle" : mode.kind === "mistakes" ? "Deine Fehler" : `Wertung ${rating ?? ""}`}
          </span>
          <span className="w-16 text-right text-xs text-muted">{puzzle?.rating ? `≈${puzzle.rating}` : ""}</span>
        </div>
        {puzzle?.title && <p className="mb-2 text-sm text-muted">{puzzle.title}</p>}
        {error && <p className="mb-2 rounded-lg bg-panel p-3 text-sm">{error}</p>}
        {puzzle && (
          <PuzzleSolver
            key={puzzle.id}
            puzzle={puzzle}
            onFinish={onFinish}
            footer={
              result && (
                <div className="mt-3 space-y-2">
                  {mode.kind === "rated" && (
                    <p className={`text-sm font-semibold ${result.delta >= 0 ? "text-accent" : "text-[#ff7769]"}`}>
                      Wertung {result.delta >= 0 ? "+" : ""}
                      {result.delta} → {rating}
                    </p>
                  )}
                  {why ? (
                    <div className="space-y-2 text-sm leading-relaxed">
                      <p>{why.text}</p>
                      {why.tip && (
                        <p className="rounded-lg bg-panel-2 p-2.5">
                          <span className="font-semibold text-gold">Merke: </span>
                          {why.tip}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button onClick={askWhy} disabled={whyLoading} className="w-full rounded-lg bg-panel-2 py-2.5 text-sm font-semibold">
                      {whyLoading ? "Gemini erklärt…" : "Warum funktioniert das?"}
                    </button>
                  )}
                  {mode.kind !== "daily" && (
                    <button onClick={() => load(mode)} className="w-full rounded-lg bg-accent py-3 font-bold text-white">
                      Nächstes Puzzle
                    </button>
                  )}
                </div>
              )
            }
          />
        )}
      </div>
    );
  }

  const lvl = levelFor(rating ?? 800);

  return (
    <div className="safe-top space-y-4 px-4">
      <h1 className="text-2xl font-bold">Puzzles</h1>

      <div className="rounded-2xl bg-panel p-4">
        <div className="flex items-center gap-4">
          <div className="text-5xl">{lvl.current.icon}</div>
          <div className="flex-1">
            <div className="text-sm text-muted">Level {lvl.index + 1}</div>
            <div className="text-xl font-bold">{lvl.current.name}</div>
            <div className="text-sm">
              Wertung <span className="font-mono font-bold">{rating ?? "–"}</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl">🔥</div>
            <div className="text-sm font-bold">{streak}</div>
            <div className="text-[10px] text-muted">Tage</div>
          </div>
        </div>
        {lvl.next && (
          <>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-bg">
              <div className="h-full rounded-full bg-accent" style={{ width: `${lvl.progress * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">
              Noch {lvl.next.min - (rating ?? 800)} Punkte bis {lvl.next.icon} {lvl.next.name} · heute {solvedToday ?? 0} gelöst
            </p>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => load({ kind: "rated" })} className="col-span-2 rounded-xl bg-accent py-4 text-lg font-bold text-white">
          Puzzle lösen
        </button>
        <button onClick={() => load({ kind: "daily" })} className="rounded-xl bg-panel py-4 font-semibold">
          📅 Tägliches Puzzle
        </button>
        <button onClick={() => load({ kind: "mistakes" }, [])} className="rounded-xl bg-panel py-4 font-semibold">
          🎯 Deine Fehler
        </button>
      </div>

      <section>
        <h2 className="mb-2 font-semibold">Nach Thema üben</h2>
        <div className="flex flex-wrap gap-2">
          {THEMES.map((t) => (
            <button key={t.id} onClick={() => load({ kind: "rated", theme: t.id })} className="rounded-full bg-panel px-3 py-1.5 text-sm">
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Dein Weg</h2>
        <ol className="relative space-y-2 border-l-2 border-line pl-5">
          {LEVELS.map((l, i) => {
            const reached = i <= lvl.index;
            return (
              <li key={l.name} className="relative">
                <span
                  className={`absolute -left-[29px] top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${
                    reached ? "bg-accent" : "bg-line"
                  }`}
                />
                <div className={`flex items-center gap-2 ${reached ? "" : "opacity-50"}`}>
                  <span className="text-xl">{l.icon}</span>
                  <span className="font-semibold">{l.name}</span>
                  <span className="ml-auto font-mono text-xs text-muted">ab {l.min}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
