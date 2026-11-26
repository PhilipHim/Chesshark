"use client";

import { useMemo, useState } from "react";
import { PuzzleSolver } from "@/components/PuzzleSolver";
import { Button, PageHeader, Panel } from "@/components/ui";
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
      <div>
        <PageHeader
          title={`Übung ${exIdx + 1} von ${lesson.exercises.length}`}
          subtitle={lesson.title}
          back={{ onClick: () => setExIdx(null), label: lesson.title }}
        />
        <PuzzleSolver
          key={exIdx}
          puzzle={puzzles[exIdx]}
          onFinish={() => {
            setFinished(true);
            if (last) void db.lessons.put({ id: `lesson-${lesson.slug}`, done: true, at: Date.now() });
          }}
          header={<p className="px-1 text-[16px] font-semibold leading-snug">{ex.prompt}</p>}
          footer={
            finished && (
              <div className="space-y-3">
                <Panel className="p-4 text-[15px] leading-relaxed">{ex.explanation}</Panel>
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    setFinished(false);
                    setExIdx(last ? null : exIdx + 1);
                  }}
                >
                  {last ? "Lektion abschließen" : "Nächste Übung"}
                </Button>
              </div>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title={lesson.title}
        subtitle={`${lesson.phase === "mittelspiel" ? "Mittelspiel" : "Endspiel"}. ${lesson.tagline}`}
        back={{ href: "/lernen", label: "Lernen" }}
      />
      <div className="space-y-6">
        {lesson.sections.map((s) => (
          <section key={s.title}>
            <h2 className="mb-1.5 text-[19px] font-semibold">{s.title}</h2>
            <p className="text-[16px] leading-relaxed text-ink/90">{s.text}</p>
          </section>
        ))}
      </div>
      {lesson.exercises.length > 0 && (
        <Button variant="primary" size="lg" className="mt-8 w-full sm:w-auto sm:min-w-60" onClick={() => setExIdx(0)}>
          {lesson.exercises.length} Übung{lesson.exercises.length === 1 ? "" : "en"} starten
        </Button>
      )}
    </div>
  );
}
