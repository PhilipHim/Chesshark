"use client";

import { useRef, useState, type ReactNode } from "react";
import { Chess } from "chess.js";
import { Board } from "./Board";
import { BoardLayout, Button } from "./ui";
import { IconBulb, IconCheck, IconEye } from "./icons";
import type { Puzzle } from "@/lib/puzzles";
import { uciToSanLine } from "@/lib/analyze";

export type PuzzleResult = "solved" | "failed";

const TEXT = {
  de: {
    toMove: (w: boolean) => `${w ? "Weiß" : "Schwarz"} am Zug`,
    find: "Finde den besten Zug.",
    wrong: "Nicht der richtige Zug. Versuch es nochmal.",
    solved: "Richtig gelöst.",
    solvedLate: "Gelöst, aber mit Fehler.",
    shown: "Lösung",
    hint: "Tipp",
    show: "Lösung zeigen",
  },
  en: {
    toMove: (w: boolean) => `${w ? "White" : "Black"} to move`,
    find: "Find the best move.",
    wrong: "Not the right move. Try again.",
    solved: "Correct.",
    solvedLate: "Solved, but not on the first try.",
    shown: "Solution",
    hint: "Hint",
    show: "Show solution",
  },
};

type Props = {
  puzzle: Puzzle;
  onFinish: (result: PuzzleResult) => void;
  lang?: "de" | "en";
  header?: ReactNode;
  footer?: ReactNode;
};

export function PuzzleSolver({ puzzle, onFinish, lang = "de", header, footer }: Props) {
  const t = TEXT[lang];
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
  const line = () => uciToSanLine(puzzle.fen, puzzle.moves, 12).join(" ");

  return (
    <BoardLayout
      board={
        <Board
          id={`puzzle-${puzzle.id}`}
          fen={fen}
          orientation={solverColor === "w" ? "white" : "black"}
          onMove={state === "playing" || state === "wrong" ? onMove : undefined}
          highlight={
            hint && expected
              ? { from: expected.slice(0, 2), to: expected.slice(0, 2), color: "rgba(255, 107, 53, 0.55)" }
              : lastMove
          }
        />
      }
      panel={
        <div className="space-y-3">
          {header}
          <div className="rounded-2xl bg-surface p-4">
            {(state === "playing" || state === "opponent") && (
              <div className="flex items-center gap-3">
                <span
                  className={`h-4 w-4 shrink-0 rounded-full ${
                    solverColor === "w" ? "bg-[#f2f5f8]" : "border border-muted/50 bg-[#173f68]"
                  }`}
                />
                <div>
                  <p className="text-[17px] font-semibold">{t.toMove(solverColor === "w")}</p>
                  <p className="text-[14px] text-muted">{t.find}</p>
                </div>
              </div>
            )}
            {state === "wrong" && <p className="text-[17px] font-semibold text-bad">{t.wrong}</p>}
            {state === "solved" && (
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    hadMistake ? "bg-seal" : "bg-good"
                  } text-white`}
                >
                  <IconCheck size={16} strokeWidth={2.5} />
                </span>
                <div>
                  <p className="text-[17px] font-semibold">{hadMistake ? t.solvedLate : t.solved}</p>
                  <p className="mt-0.5 font-mono text-[13px] text-muted">{line()}</p>
                </div>
              </div>
            )}
            {state === "shown" && (
              <div>
                <p className="text-[17px] font-semibold">{t.shown}</p>
                <p className="mt-0.5 font-mono text-[13px] text-muted">{line()}</p>
              </div>
            )}
            {(state === "playing" || state === "wrong" || state === "opponent") && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button onClick={() => setHint(true)} disabled={state === "opponent" || hint} size="sm">
                  <IconBulb size={18} /> {t.hint}
                </Button>
                <Button onClick={showSolution} disabled={state === "opponent"} size="sm">
                  <IconEye size={18} /> {t.show}
                </Button>
              </div>
            )}
          </div>
          {footer}
        </div>
      }
    />
  );
}
