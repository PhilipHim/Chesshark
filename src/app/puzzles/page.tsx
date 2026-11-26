"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { getStreak, LEVEL_COUNT, passedCount, THEMES } from "@/lib/puzzles";
import { PageHeader } from "@/components/ui";
import { IconCalendar, IconTarget } from "@/components/icons";

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-surface px-4 py-3.5">
      <p className="tabular font-mono text-[26px] font-semibold leading-none">{value}</p>
      <p className="mt-1.5 text-[13px] text-muted">{label}</p>
    </div>
  );
}

export default function PuzzlesHub() {
  const progress = useLiveQuery(() => db.themeProgress.toArray(), []);
  const solved = useLiveQuery(() => db.puzzleAttempts.filter((a) => a.success).count(), []);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    let alive = true;
    getStreak().then((s) => alive && setStreak(s));
    return () => {
      alive = false;
    };
  }, []);

  const byTheme = new Map((progress ?? []).map((p) => [p.theme, p]));
  const levels = (progress ?? []).reduce((s, p) => s + passedCount(p), 0);

  return (
    <div>
      <PageHeader
        title="Puzzles"
        actions={
          <>
            <Link href="/puzzles/daily" className="flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 text-[14px] font-semibold hover:bg-surface-2">
              <IconCalendar size={17} /> Daily
            </Link>
            <Link href="/puzzles/mistakes" className="flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 text-[14px] font-semibold hover:bg-surface-2">
              <IconTarget size={17} /> Mistakes
            </Link>
          </>
        }
      />

      <div className="mb-8 grid grid-cols-3 gap-3">
        <Stat value={solved ?? 0} label="Solved" />
        <Stat value={levels} label="Levels" />
        <Stat value={streak} label="Day streak" />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {THEMES.map((t) => {
          const passed = passedCount(byTheme.get(t.id));
          return (
            <Link key={t.id} href={`/puzzles/${t.id}`} className="rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-2">
              <p className="truncate text-[16px] font-semibold">{t.name}</p>
              <div className="mt-3 flex items-center gap-2.5">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-seal/40">
                  <div className="h-full rounded-full bg-white" style={{ width: `${(passed / LEVEL_COUNT) * 100}%` }} />
                </div>
                <span className="tabular font-mono text-[12px] text-muted">
                  {passed}/{LEVEL_COUNT}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
