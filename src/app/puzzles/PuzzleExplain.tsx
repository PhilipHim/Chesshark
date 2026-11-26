"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { IconSpark } from "@/components/icons";
import { explainPuzzle } from "@/lib/explain";
import { uciToSanLine } from "@/lib/analyze";
import type { Puzzle } from "@/lib/puzzles";

/** "Why does this work?" box, answered by Gemini in English. */
export function PuzzleExplain({ puzzle }: { puzzle: Puzzle }) {
  const [why, setWhy] = useState<{ text: string; tip?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = async () => {
    setLoading(true);
    setError(null);
    try {
      setWhy(await explainPuzzle(puzzle.fen, uciToSanLine(puzzle.fen, puzzle.moves, 12), puzzle.themes, "en"));
    } catch {
      setError("The explanation could not be loaded. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  };

  if (why)
    return (
      <div className="rounded-2xl bg-surface p-4 text-[15px] leading-relaxed">
        <p>{why.text}</p>
        {why.tip && (
          <p className="mt-3 border-t border-line pt-3 text-muted">
            <span className="font-semibold text-ink">Remember. </span>
            {why.tip}
          </p>
        )}
      </div>
    );

  return (
    <div>
      <Button onClick={ask} disabled={loading} className="w-full">
        <IconSpark size={18} /> {loading ? "Thinking..." : "Why does this work?"}
      </Button>
      {error && <p className="mt-2 text-[14px] text-bad">{error}</p>}
    </div>
  );
}
