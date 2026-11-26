"use client";

import { useRef, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import type { Puzzle } from "@/lib/puzzles";
import { uciToSanLine } from "@/lib/analyze";

export type PuzzleResult = "solved" | "failed";

type Props = {
  puzzle: Puzzle;
  onFinish: (result: PuzzleResult) => void;
  /** Called once the first wrong move is made (for rating) */
  onFirstMistake?: () => void;
  footer?: React.ReactNode;
};

export function PuzzleSolver({ puzzle, onFinish, onFirstMistake, footer }: Props) {
  const solverColor = puzzle.fen.split(" ")[1] as "w" | "b";
  const [fen, setFen] = useState(puzzle.fen);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<"playing" | "opponent" | "wrong" | "solved" | "shown">("playing");
  const [hint, setHint] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(
    puzzle.lastMove ? { from: puzzle.lastMove.slice(0, 2), to: puzzle.lastMove.slice(2, 4) } : null,
  );
  const [hadMistake, setHadMistake] = useState(false);
  const failed = useRef(false);
  const finished = useRef(false);

  const markFailed = () => {
    if (failed.current) return;
    failed.current = true;
    setHadMistake(true);
    onFirstMistake?.();
  };

  const finish = (r: PuzzleResult) => {
    if (finished.current) return;
    finished.current = true;
    onFinish(r);
  };

  const playOpponent = (fromFen: string, idx: number) => {
    const u = puzzle.moves[idx];
    if (!u) return;
    setState("opponent");
    setTimeout(() => {
      const chess = new Chess(fromFen);
      chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      setFen(chess.fen());
      setLastMove({ from: u.slice(0, 2), to: u.slice(2, 4) });
      setStep(idx + 1);
      setState("playing");
    }, 450);
  };

  const onMove = (from: string, to: string, promotion?: string) => {
    if (state !== "playing" && state !== "wrong") return false;
    setState("playing");
    const expected = puzzle.moves[step];
    const chess = new Chess(fen);
    let move;
    try {
      move = chess.move({ from, to, promotion });
    } catch {
      return false;
    }
    const uci = from + to + (move.promotion ?? "");
    const correct = uci === expected || chess.isCheckmate();
    if (!correct) {
      markFailed();
      // Show the wrong move briefly, then take it back
      setState("opponent");
      setFen(chess.fen());
      setLastMove({ from, to });
      setTimeout(() => {
        setFen(fen);
        setLastMove(null);
        setState("wrong");
      }, 700);
      return true;
    }
    setFen(chess.fen());
    setLastMove({ from, to });
    setHint(false);
    const nextIdx = step + 1;
    if (nextIdx >= puzzle.moves.length || chess.isCheckmate()) {
      setStep(nextIdx);
      setState("solved");
      finish(failed.current ? "failed" : "solved");
    } else {
      setStep(nextIdx);
      playOpponent(chess.fen(), nextIdx);
    }
    return true;
  };

  const showSolution = () => {
    markFailed();
    const chess = new Chess(fen);
    const rest = puzzle.moves.slice(step);
    let i = 0;
    setState("shown");
    const tick = () => {
      const u = rest[i++];
      if (!u) {
        finish("failed");
        return;
      }
      chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      setFen(chess.fen());
      setLastMove({ from: u.slice(0, 2), to: u.slice(2, 4) });
      setTimeout(tick, 650);
    };
    tick();
  };

  const expected = puzzle.moves[step];
  const toMoveText = solverColor === "w" ? "Weiß" : "Schwarz";

  return (
    <div>
      <Board
        id={`puzzle-${puzzle.id}`}
        fen={fen}
        orientation={solverColor === "w" ? "white" : "black"}
        onMove={state === "playing" || state === "wrong" ? onMove : undefined}
        highlight={
          hint && expected
            ? { from: expected.slice(0, 2), to: expected.slice(0, 2), color: "rgba(92,139,176,0.7)" }
            : lastMove
        }
      />
      <div className="mt-3 rounded-xl bg-panel p-3">
        {(state === "playing" || state === "opponent") && (
          <p className="font-semibold">
            <span className={`mr-2 inline-block h-3 w-3 rounded-sm ${solverColor === "w" ? "bg-white" : "bg-black border border-line"}`} />
            {toMoveText} am Zug. Finde den besten Zug.
          </p>
        )}
        {state === "wrong" && <p className="font-semibold text-[#ff7769]">Das ist nicht der richtige Zug. Versuch es nochmal.</p>}
        {state === "solved" && (
          <p className="font-semibold text-accent">
            {hadMistake ? "Gelöst, aber mit Fehler." : "Richtig gelöst!"}{" "}
            <span className="font-normal text-muted">({uciToSanLine(puzzle.fen, puzzle.moves, 12).join(" ")})</span>
          </p>
        )}
        {state === "shown" && (
          <p className="font-semibold text-gold">Lösung: {uciToSanLine(puzzle.fen, puzzle.moves, 12).join(" ")}</p>
        )}
        {(state === "playing" || state === "wrong") && (
          <div className="mt-2 flex gap-2 text-sm">
            <button onClick={() => setHint(true)} className="flex-1 rounded-lg bg-panel-2 py-2">
              Tipp
            </button>
            <button onClick={showSolution} className="flex-1 rounded-lg bg-panel-2 py-2">
              Lösung zeigen
            </button>
          </div>
        )}
        {footer}
      </div>
    </div>
  );
}
