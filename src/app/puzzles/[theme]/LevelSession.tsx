"use client";

import { useEffect, useState } from "react";
import { PuzzleSolver, type PuzzleResult } from "@/components/PuzzleSolver";
import { Button, PageHeader, Panel } from "@/components/ui";
import { IconStar } from "@/components/icons";
import {
  completeLevel,
  LEVEL_COUNT,
  levelPuzzles,
  PASS_SCORE,
  PUZZLES_PER_LEVEL,
  recordAttempt,
  type Puzzle,
} from "@/lib/puzzles";
import { PuzzleExplain } from "../PuzzleExplain";

type Theme = { id: string; name: string };

export function LevelSession({
  theme,
  level,
  onExit,
  onNext,
}: {
  theme: Theme;
  level: number;
  onExit: () => void;
  onNext: (level: number) => void;
}) {
  const [puzzles, setPuzzles] = useState<Puzzle[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<PuzzleResult[]>([]);
  const [earned, setEarned] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    levelPuzzles(theme.id, level)
      .then((p) => alive && setPuzzles(p))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [theme.id, level]);

  const puzzle = puzzles?.[index];
  const answered = results.length > index;
  const score = results.filter((r) => r === "solved").length;
  const total = puzzles?.length ?? PUZZLES_PER_LEVEL;

  const onFinish = async (r: PuzzleResult) => {
    if (!puzzle) return;
    setResults((prev) => [...prev, r]);
    await recordAttempt(puzzle, r === "solved");
  };

  const next = async () => {
    if (index + 1 < total) {
      setIndex(index + 1);
      return;
    }
    setEarned(await completeLevel(theme.id, level, score));
  };

  const header = (
    <PageHeader
      title={`Level ${level}`}
      subtitle={theme.name}
      back={{ onClick: onExit, label: "Map" }}
    />
  );

  if (earned !== null) {
    const passed = earned > 0;
    return (
      <div>
        {header}
        <Panel className="mx-auto max-w-md p-6 text-center">
          <div className="flex justify-center gap-2">
            {[0, 1, 2].map((i) => (
              <IconStar
                key={i}
                size={44}
                filled={i < earned}
                className={i < earned ? "text-coral" : "text-seal"}
                strokeWidth={1.5}
              />
            ))}
          </div>
          <h2 className="mt-4 text-[26px] font-bold">
            {earned === 3 ? "Perfect." : passed ? "Level complete." : "Not quite."}
          </h2>
          <p className="tabular mt-1 text-[17px] text-muted">
            {score} of {total} solved on the first try
          </p>
          <p className="mt-3 text-[15px] text-muted">
            {passed
              ? level < LEVEL_COUNT
                ? `Level ${level + 1} is unlocked.`
                : `You finished every level of ${theme.name}.`
              : `You need ${PASS_SCORE} correct to pass. The puzzles change each time.`}
          </p>
          <div className="mt-6 grid gap-2">
            {passed && level < LEVEL_COUNT && (
              <Button variant="primary" size="lg" onClick={() => onNext(level + 1)}>
                Next level
              </Button>
            )}
            <Button variant={passed ? "secondary" : "primary"} size="lg" onClick={() => onNext(level)}>
              {passed ? "Play again" : "Try again"}
            </Button>
            <Button variant="ghost" onClick={onExit}>
              Back to map
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  return (
    <div>
      {header}
      {error && <Panel className="p-4 text-[15px]">{error}</Panel>}
      {!puzzles && !error && <p className="text-muted">Loading puzzles...</p>}
      {puzzle && (
        <PuzzleSolver
          key={puzzle.id}
          puzzle={puzzle}
          lang="en"
          onFinish={onFinish}
          header={
            <div className="flex items-center gap-3">
              <div className="flex flex-1 gap-1.5" aria-label={`Puzzle ${index + 1} of ${total}`}>
                {Array.from({ length: total }, (_, i) => (
                  <span
                    key={i}
                    className={`h-2 flex-1 rounded-full ${
                      results[i] === "solved"
                        ? "bg-good"
                        : results[i] === "failed"
                          ? "bg-bad"
                          : i === index
                            ? "bg-ink/70"
                            : "bg-surface-2"
                    }`}
                  />
                ))}
              </div>
              <span className="tabular font-mono text-[13px] text-muted">
                {index + 1}/{total}
              </span>
            </div>
          }
          footer={
            answered && (
              <div className="space-y-2">
                <Button variant="primary" size="lg" className="w-full" onClick={next}>
                  {index + 1 < total ? "Next puzzle" : "See result"}
                </Button>
                <PuzzleExplain puzzle={puzzle} />
              </div>
            )
          }
        />
      )}
    </div>
  );
}
