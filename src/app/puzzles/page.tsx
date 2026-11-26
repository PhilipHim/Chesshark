"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getSetting } from "@/lib/db";
import {
  getStreak,
  LEVEL_COUNT,
  passedCount,
  THEMES,
  themeById,
  unlockedLevel,
  type ThemeGroup,
} from "@/lib/puzzles";
import { PageHeader, Panel, Section } from "@/components/ui";
import { IconCalendar, IconChevronRight, IconStar, IconTarget } from "@/components/icons";

const GROUPS: ThemeGroup[] = ["Checkmates", "Tactics", "Endgames", "Technique"];

function LevelTrack({ passed, current }: { passed: number; current?: number }) {
  return (
    <div className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: LEVEL_COUNT }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 flex-1 rounded-full ${
            i < passed ? "bg-seal" : i + 1 === current ? "bg-coral" : "bg-canvas/80"
          }`}
        />
      ))}
    </div>
  );
}

export default function PuzzlesHub() {
  const progress = useLiveQuery(() => db.themeProgress.toArray(), []);
  const solvedToday = useLiveQuery(
    () =>
      db.puzzleAttempts
        .where("at")
        .above(new Date(new Date().toDateString()).getTime())
        .filter((a) => a.success)
        .count(),
    [],
  );
  const [streak, setStreak] = useState(0);
  const [lastTheme, setLastTheme] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([getStreak(), getSetting("lastTheme")]).then(([s, t]) => {
      if (!alive) return;
      setStreak(s);
      setLastTheme(t ?? null);
    });
    return () => {
      alive = false;
    };
  }, []);

  const byTheme = new Map((progress ?? []).map((p) => [p.theme, p]));
  const resume = themeById(lastTheme ?? "") ?? THEMES[0];
  const resumeProgress = byTheme.get(resume.id);
  const resumeLevel = unlockedLevel(resumeProgress);
  const totalStars = (progress ?? []).reduce((s, p) => s + p.stars.reduce((a, b) => a + b, 0), 0);

  return (
    <div>
      <PageHeader title="Puzzles" subtitle="Every theme is its own world with 20 levels. Pick any of them." />

      <div className="mb-8 grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Link
          href={`/puzzles/${resume.id}`}
          className="group flex flex-col justify-between rounded-2xl bg-surface p-5 transition-colors hover:bg-surface-2 lg:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-coral">
                {lastTheme ? "Continue" : "Start here"}
              </p>
              <h2 className="mt-1 text-[26px] font-bold leading-tight tracking-tight">{resume.name}</h2>
              <p className="mt-1 text-[15px] text-muted">
                Level {resumeLevel} of {LEVEL_COUNT}
              </p>
            </div>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-coral text-[17px] font-bold text-white">
              {resumeLevel}
            </span>
          </div>
          <div className="mt-6">
            <LevelTrack passed={passedCount(resumeProgress)} current={resumeLevel} />
          </div>
        </Link>

        <Panel className="divide-y divide-line">
          <Link href="/puzzles/daily" className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface-2/50">
            <IconCalendar className="text-muted" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Daily puzzle</p>
              <p className="text-[14px] text-muted">Today&apos;s puzzle from chess.com</p>
            </div>
            <IconChevronRight size={18} className="text-muted" />
          </Link>
          <Link href="/puzzles/mistakes" className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-surface-2/50">
            <IconTarget className="text-muted" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Your mistakes</p>
              <p className="text-[14px] text-muted">Replay positions you got wrong</p>
            </div>
            <IconChevronRight size={18} className="text-muted" />
          </Link>
          <div className="grid grid-cols-3 px-4 py-3.5 text-center">
            <div>
              <p className="tabular font-mono text-[20px] font-semibold">{streak}</p>
              <p className="text-[12px] text-muted">day streak</p>
            </div>
            <div>
              <p className="tabular font-mono text-[20px] font-semibold">{solvedToday ?? 0}</p>
              <p className="text-[12px] text-muted">solved today</p>
            </div>
            <div>
              <p className="tabular font-mono text-[20px] font-semibold">{totalStars}</p>
              <p className="text-[12px] text-muted">stars</p>
            </div>
          </div>
        </Panel>
      </div>

      {GROUPS.map((group) => (
        <Section key={group} title={group}>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {THEMES.filter((t) => t.group === group).map((t) => {
              const p = byTheme.get(t.id);
              const passed = passedCount(p);
              const stars = p ? p.stars.reduce((a, b) => a + b, 0) : 0;
              return (
                <Link
                  key={t.id}
                  href={`/puzzles/${t.id}`}
                  className="flex flex-col rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-[17px] font-semibold">{t.name}</h3>
                    <span className="tabular shrink-0 font-mono text-[13px] text-muted">
                      {passed}/{LEVEL_COUNT}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 flex-1 text-[14px] leading-snug text-muted">{t.blurb}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex-1">
                      <LevelTrack passed={passed} current={passed > 0 ? passed + 1 : undefined} />
                    </div>
                    {stars > 0 && (
                      <span className="tabular flex items-center gap-1 font-mono text-[12px] text-muted">
                        <IconStar size={13} filled className="text-ink" />
                        {stars}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </Section>
      ))}
    </div>
  );
}
