"use client";

import Link from "next/link";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { courses, lessons } from "@/content";
import type { Course } from "@/content/types";
import { db } from "@/lib/db";
import { useMyOpenings } from "@/lib/myOpenings";
import { Button, PageHeader, Panel, Section, Toggle } from "@/components/ui";
import { IconCheck, IconChevronRight } from "@/components/icons";

function SideMark({ side }: { side: "w" | "b" }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] text-muted">
      <span
        className={`h-2.5 w-2.5 rounded-full ${side === "w" ? "bg-[#e9eef3]" : "bg-[#0b1b2e] ring-1 ring-muted/60"}`}
      />
      {side === "w" ? "Weiß" : "Schwarz"}
    </span>
  );
}

export default function LearnPage() {
  const done = useLiveQuery(
    async () => new Set((await db.lessons.toArray()).filter((l) => l.done).map((l) => l.id)),
    [],
  );
  const [mine, toggleMine] = useMyOpenings();
  const [editing, setEditing] = useState(false);

  const myCourses = courses.filter((c) => mine?.includes(c.slug));
  const others = courses.filter((c) => !mine?.includes(c.slug));

  const courseCard = (c: Course) => {
    const trainable = c.lines.filter((l) => l.kind !== "trap");
    const finished = trainable.filter((l) => done?.has(l.id)).length;
    return (
      <Link
        key={c.slug}
        href={`/lernen/eroeffnung/${c.slug}`}
        className="flex flex-col rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-2"
      >
        <div className="flex items-center justify-between">
          <SideMark side={c.side} />
          <span className="tabular font-mono text-[13px] text-muted">
            {finished}/{trainable.length}
          </span>
        </div>
        <h3 className="mt-2 text-[18px] font-semibold">{c.name}</h3>
        <p className="mt-1 flex-1 text-[14px] leading-snug text-muted">{c.tagline}</p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-canvas/70">
          <div
            className="h-full rounded-full bg-seal"
            style={{ width: `${(finished / Math.max(1, trainable.length)) * 100}%` }}
          />
        </div>
      </Link>
    );
  };

  const lessonList = (phase: "mittelspiel" | "endspiel") => (
    <Panel className="divide-y divide-line overflow-hidden">
      {lessons
        .filter((l) => l.phase === phase)
        .map((l) => {
          const isDone = done?.has(`lesson-${l.slug}`);
          return (
            <Link
              key={l.slug}
              href={`/lernen/lektion/${l.slug}`}
              className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/60"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  isDone ? "bg-seal text-white" : "bg-surface-2 text-muted"
                }`}
              >
                {isDone ? <IconCheck size={15} strokeWidth={2.5} /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{l.title}</p>
                <p className="truncate text-[14px] text-muted">{l.tagline}</p>
              </div>
              <IconChevronRight size={18} className="shrink-0 text-muted" />
            </Link>
          );
        })}
    </Panel>
  );

  return (
    <div>
      <PageHeader title="Lernen" subtitle="Eröffnungen Zug für Zug, dazu Mittelspiel und Endspiel." />

      <Section
        title="Deine Eröffnungen"
        aside={
          <button onClick={() => setEditing((e) => !e)} className="text-[15px] font-semibold text-coral">
            {editing ? "Fertig" : "Auswählen"}
          </button>
        }
      >
        {editing ? (
          <Panel className="divide-y divide-line">
            {(["w", "b"] as const).map((side) => (
              <div key={side}>
                <p className="px-4 pt-3 text-[13px] font-semibold text-muted">
                  {side === "w" ? "Mit Weiß" : "Mit Schwarz"}
                </p>
                {courses
                  .filter((c) => c.side === side)
                  .map((c) => (
                    <Toggle
                      key={c.slug}
                      label={c.name}
                      checked={!!mine?.includes(c.slug)}
                      onChange={(v) => toggleMine(c.slug, v)}
                    />
                  ))}
              </div>
            ))}
          </Panel>
        ) : myCourses.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{myCourses.map(courseCard)}</div>
        ) : (
          mine && (
            <Panel className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
              <p className="flex-1 text-[15px] text-muted">
                Wähle aus, welche Eröffnungen du spielst. Sie stehen dann hier oben.
              </p>
              <Button variant="primary" onClick={() => setEditing(true)}>
                Eröffnungen wählen
              </Button>
            </Panel>
          )
        )}
      </Section>

      {others.length > 0 && !editing && (
        <Section title={myCourses.length ? "Weitere Eröffnungen" : "Alle Eröffnungen"}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{others.map(courseCard)}</div>
        </Section>
      )}

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Mittelspiel">{lessonList("mittelspiel")}</Section>
        <Section title="Endspiel">{lessonList("endspiel")}</Section>
      </div>
    </div>
  );
}
