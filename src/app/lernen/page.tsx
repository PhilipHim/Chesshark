"use client";

import Link from "next/link";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { courses, lessons } from "@/content";
import type { Course } from "@/content/types";
import { db } from "@/lib/db";
import { useMyOpenings } from "@/lib/myOpenings";
import { PageHeader, Panel, Section, Toggle } from "@/components/ui";
import { IconCheck, IconChevronRight, IconPlus } from "@/components/icons";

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
        className="rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-2"
      >
        <h3 className="text-[16px] font-semibold leading-snug">{c.name}</h3>
        <div className="mt-3 flex items-center gap-2.5">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-seal/40">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${(finished / Math.max(1, trainable.length)) * 100}%` }}
            />
          </div>
          <span className="tabular font-mono text-[12px] text-muted">
            {finished}/{trainable.length}
          </span>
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
              <p className="min-w-0 flex-1 truncate font-semibold">{l.title}</p>
              <IconChevronRight size={18} className="shrink-0 text-muted" />
            </Link>
          );
        })}
    </Panel>
  );

  return (
    <div>
      <PageHeader title="Lernen" />

      <Section
        title="Deine Eröffnungen"
        aside={
          <button onClick={() => setEditing((e) => !e)} className="text-[15px] font-semibold text-ink">
            {editing ? "Fertig" : "Bearbeiten"}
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
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{myCourses.map(courseCard)}</div>
        ) : (
          mine && (
            <button
              onClick={() => setEditing(true)}
              className="flex h-16 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/30 text-[15px] font-semibold text-muted hover:border-white/60 hover:text-ink"
            >
              <IconPlus size={18} /> Eröffnungen wählen
            </button>
          )
        )}
      </Section>

      {others.length > 0 && !editing && (
        <Section title={myCourses.length ? "Weitere" : "Eröffnungen"}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">{others.map(courseCard)}</div>
        </Section>
      )}

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Mittelspiel">{lessonList("mittelspiel")}</Section>
        <Section title="Endspiel">{lessonList("endspiel")}</Section>
      </div>
    </div>
  );
}
