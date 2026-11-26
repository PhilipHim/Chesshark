"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { courses, lessons } from "@/content";
import { db } from "@/lib/db";

export default function LearnPage() {
  const done = useLiveQuery(async () => new Set((await db.lessons.toArray()).filter((l) => l.done).map((l) => l.id)), []);
  const mine = courses.filter((c) => c.mine);
  const others = courses.filter((c) => !c.mine);

  const courseCard = (c: (typeof courses)[number]) => {
    const trainable = c.lines.filter((l) => l.kind !== "trap");
    const finished = trainable.filter((l) => done?.has(l.id)).length;
    return (
      <Link key={c.slug} href={`/lernen/eroeffnung/${c.slug}`} className="block rounded-xl bg-panel p-4 active:bg-panel-2">
        <div className="flex items-center gap-2">
          <span className={`h-3 w-3 rounded-sm ${c.side === "w" ? "bg-white" : "border border-line bg-black"}`} />
          <span className="font-bold">{c.name}</span>
          <span className="ml-auto text-xs text-muted">
            {finished}/{trainable.length}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted">{c.tagline}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded bg-bg">
          <div className="h-full bg-accent" style={{ width: `${(finished / Math.max(1, trainable.length)) * 100}%` }} />
        </div>
      </Link>
    );
  };

  const lessonCard = (l: (typeof lessons)[number]) => (
    <Link key={l.slug} href={`/lernen/lektion/${l.slug}`} className="flex items-center gap-3 rounded-xl bg-panel p-4 active:bg-panel-2">
      <div className="flex-1">
        <div className="font-bold">{l.title}</div>
        <p className="text-sm text-muted">{l.tagline}</p>
      </div>
      {done?.has(`lesson-${l.slug}`) && <span className="text-accent">✓</span>}
    </Link>
  );

  return (
    <div className="safe-top space-y-5 px-4">
      <h1 className="text-2xl font-bold">Lernen</h1>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Deine Eröffnungen</h2>
        {mine.map(courseCard)}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Weitere Eröffnungen</h2>
        {others.map(courseCard)}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Mittelspiel</h2>
        {lessons.filter((l) => l.phase === "mittelspiel").map(lessonCard)}
      </section>

      <section className="space-y-2 pb-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">Endspiel</h2>
        {lessons.filter((l) => l.phase === "endspiel").map(lessonCard)}
      </section>
    </div>
  );
}
