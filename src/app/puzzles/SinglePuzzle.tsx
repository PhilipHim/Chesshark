"use client";

import { useEffect, useState } from "react";
import { PuzzleSolver } from "@/components/PuzzleSolver";
import { Button, PageHeader, Panel } from "@/components/ui";
import { dailyPuzzle, mistakePuzzles, recordAttempt, type Puzzle } from "@/lib/puzzles";
import { PuzzleExplain } from "./PuzzleExplain";

/** Daily puzzle and the "Your mistakes" queue. */
export function SinglePuzzle({ mode }: { mode: "daily" | "mistakes" }) {
  const [queue, setQueue] = useState<Puzzle[] | null>(null);
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    (mode === "daily" ? dailyPuzzle().then((p) => (p ? [p] : [])) : mistakePuzzles()).then(
      (list) => alive && setQueue(list),
    );
    return () => {
      alive = false;
    };
  }, [mode]);

  const puzzle = queue?.[index];
  const title = mode === "daily" ? "Daily puzzle" : "Your mistakes";

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={
          mode === "daily"
            ? puzzle?.title
            : queue?.length
              ? `${index + 1} of ${queue.length} positions from your analysed games`
              : undefined
        }
        back={{ href: "/puzzles", label: "Puzzles" }}
      />
      {queue === null && <p className="text-muted">Loading...</p>}
      {queue?.length === 0 && (
        <Panel className="max-w-lg p-5 text-[15px] leading-relaxed text-muted">
          {mode === "daily"
            ? "The daily puzzle from chess.com could not be loaded. Check your connection and try again."
            : "No mistakes yet. Analyse a few of your games first, then the positions where you went wrong show up here."}
        </Panel>
      )}
      {puzzle && (
        <PuzzleSolver
          key={puzzle.id}
          puzzle={puzzle}
          lang="en"
          onFinish={(r) => {
            setDone(true);
            void recordAttempt(puzzle, r === "solved");
          }}
          header={mode === "mistakes" && puzzle.title ? <p className="px-1 text-[15px] text-muted">{puzzle.title}</p> : null}
          footer={
            done && (
              <div className="space-y-2">
                {mode === "mistakes" && index + 1 < (queue?.length ?? 0) && (
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    onClick={() => {
                      setDone(false);
                      setIndex(index + 1);
                    }}
                  >
                    Next position
                  </Button>
                )}
                <PuzzleExplain puzzle={puzzle} />
              </div>
            )
          }
        />
      )}
    </div>
  );
}
