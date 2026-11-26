"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PuzzleSolver } from "@/components/PuzzleSolver";
import { lessonBySlug } from "@/content";
import { db } from "@/lib/db";
import type { Puzzle } from "@/lib/puzzles";

export function LessonView({ slug }: { slug: string }) {
  const lesson = lessonBySlug(slug)!;
  const [exIdx, setExIdx] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const puzzles: Puzzle[] = useMemo(
    () =>
      lesson.exercises.map((e, i) => ({
        id: `${lesson.slug}-${i}`,
        fen: e.fen,
        moves: e.solution,
        rating: 0,
        themes: "",
        source: "own",
      })),
    [lesson],
  );

  if (exIdx !== null) {
    const ex = lesson.exercises[exIdx];
    const last = exIdx === lesson.exercises.length - 1;
    return (
      <div className="safe-top px-3 pb-4">
        <div className="mb-2 flex items-center justify-between">
          <button onClick={() => setExIdx(null)} className="text-sm text-muted">
            ‹ {lesson.title}
          </button>
          <span className="text-xs text-muted">
            Übung {exIdx + 1}/{lesson.exercises.length}
          </span>
        </div>
        <p className="mb-2 font-semibold">{ex.prompt}</p>
        <PuzzleSolver
          key={exIdx}
          puzzle={puzzles[exIdx]}
          onFinish={() => {
            setFinished(true);
            if (last) void db.lessons.put({ id: `lesson-${lesson.slug}`, done: true, at: Date.now() });
          }}
          footer={
            finished && (
              <div className="mt-3 space-y-3">
                <p className="text-sm leading-relaxed">{ex.explanation}</p>
                <button
                  onClick={() => {
                    setFinished(false);
                    setExIdx(last ? null : exIdx + 1);
                  }}
                  className="w-full rounded-lg bg-accent py-3 font-bold text-white"
                >
                  {last ? "Lektion abschließen" : "Nächste Übung"}
                </button>
              </div>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="safe-top space-y-4 px-4 pb-4">
      <Link href="/lernen" className="text-sm text-muted">
        ‹ Lernen
      </Link>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">{lesson.phase === "mittelspiel" ? "Mittelspiel" : "Endspiel"}</p>
        <h1 className="text-2xl font-bold">{lesson.title}</h1>
        <p className="text-sm text-muted">{lesson.tagline}</p>
      </div>
      {lesson.sections.map((s) => (
        <section key={s.title} className="rounded-xl bg-panel p-4">
          <h2 className="mb-1 font-bold">{s.title}</h2>
          <p className="text-sm leading-relaxed">{s.text}</p>
        </section>
      ))}
      {lesson.exercises.length > 0 && (
        <button onClick={() => setExIdx(0)} className="w-full rounded-xl bg-accent py-4 text-lg font-bold text-white">
          {lesson.exercises.length} Übung{lesson.exercises.length === 1 ? "" : "en"} starten
        </button>
      )}
    </div>
  );
}
