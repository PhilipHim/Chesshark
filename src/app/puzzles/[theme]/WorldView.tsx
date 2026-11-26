"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import {
  LEVEL_COUNT,
  levelRanges,
  passedCount,
  PASS_SCORE,
  PUZZLES_PER_LEVEL,
  themeById,
  unlockedLevel,
} from "@/lib/puzzles";
import { Button, PageHeader, Panel } from "@/components/ui";
import { IconCheck, IconLock, IconStar } from "@/components/icons";
import { LevelSession } from "./LevelSession";

const CHAPTERS = ["Foundations", "Building up", "Getting serious", "Expert"];
const PER_CHAPTER = LEVEL_COUNT / CHAPTERS.length;
/** Horizontal offsets of the winding path, in node widths */
const WAVE = [0, 0.75, 1.15, 0.75, 0, -0.75, -1.15, -0.75];

function Stars({ count, size = 14 }: { count: number; size?: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <IconStar key={i} size={size} filled={i < count} className={i < count ? "text-ink" : "text-seal"} />
      ))}
    </span>
  );
}

export function WorldView({ themeId }: { themeId: string }) {
  const theme = themeById(themeId)!;
  const progress = useLiveQuery(() => db.themeProgress.get(themeId), [themeId]);
  const [ranges, setRanges] = useState<[number, number][] | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [session, setSession] = useState(0);

  useEffect(() => {
    let alive = true;
    levelRanges().then((r) => alive && setRanges(r[themeId] ?? null));
    return () => {
      alive = false;
    };
  }, [themeId]);

  const current = unlockedLevel(progress);
  const passed = passedCount(progress);
  const stars = progress?.stars ?? Array(LEVEL_COUNT).fill(0);
  const totalStars = stars.reduce((a, b) => a + b, 0);

  if (playing) {
    return (
      <LevelSession
        key={`${playing}-${session}`}
        theme={theme}
        level={playing}
        onExit={() => setPlaying(null)}
        onNext={(lvl) => {
          setSession((s) => s + 1);
          setPlaying(lvl);
        }}
      />
    );
  }

  const range = ranges?.[current - 1];

  return (
    <div>
      <PageHeader title={theme.name} subtitle={theme.blurb} back={{ href: "/puzzles", label: "Puzzles" }} />

      <div className="lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-10">
        <Panel className="mb-8 p-5 lg:sticky lg:top-8">
          <div className="flex items-baseline justify-between">
            <p className="text-[15px] text-muted">Progress</p>
            <p className="tabular font-mono text-[15px]">
              {passed}/{LEVEL_COUNT}
            </p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-canvas/70">
            <div className="h-full rounded-full bg-seal" style={{ width: `${(passed / LEVEL_COUNT) * 100}%` }} />
          </div>
          <div className="mt-5 flex items-center justify-between">
            <div>
              <p className="text-[13px] text-muted">Next up</p>
              <p className="text-[22px] font-bold">Level {current}</p>
              {range && (
                <p className="tabular text-[13px] text-muted">
                  Puzzles rated {range[0]} to {range[1]}
                </p>
              )}
            </div>
            <div className="text-right">
              <p className="text-[13px] text-muted">Stars</p>
              <p className="tabular font-mono text-[22px] font-semibold">
                {totalStars}
                <span className="text-[15px] text-muted">/{LEVEL_COUNT * 3}</span>
              </p>
            </div>
          </div>
          <Button variant="primary" size="lg" className="mt-5 w-full" onClick={() => setPlaying(current)}>
            Start level {current}
          </Button>
          <p className="mt-3 text-[13px] leading-snug text-muted">
            Each level has {PUZZLES_PER_LEVEL} puzzles. Solve {PASS_SCORE} on the first try to unlock the next one.
          </p>
        </Panel>

        <ol className="mx-auto w-full max-w-md pb-10">
          {CHAPTERS.map((chapter, c) => {
            const from = c * PER_CHAPTER + 1;
            const to = from + PER_CHAPTER - 1;
            const lo = ranges?.[from - 1]?.[0];
            const hi = ranges?.[to - 1]?.[1];
            return (
              <li key={chapter} className="mb-6">
                <div className="mb-6 flex items-center gap-3">
                  <span className="h-px flex-1 bg-line" />
                  <span className="text-center">
                    <span className="block text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">
                      {chapter}
                    </span>
                    {lo != null && hi != null && (
                      <span className="tabular block text-[12px] text-muted/80">
                        Rated {lo} to {hi}
                      </span>
                    )}
                  </span>
                  <span className="h-px flex-1 bg-line" />
                </div>
                <ol className="flex flex-col items-center gap-5">
                  {Array.from({ length: PER_CHAPTER }, (_, i) => {
                    const level = from + i;
                    const s = stars[level - 1] ?? 0;
                    const done = s > 0;
                    const isCurrent = level === current && !done;
                    const locked = level > current;
                    const offset = WAVE[(level - 1) % WAVE.length];
                    return (
                      <li
                        key={level}
                        className="relative flex flex-col items-center"
                        style={{ transform: `translateX(${offset * 72}px)` }}
                      >
                        {isCurrent && (
                          <span className="mb-2 rounded-lg bg-surface-2 px-2.5 py-1 text-[12px] font-bold uppercase tracking-wide text-coral">
                            Start
                          </span>
                        )}
                        <button
                          disabled={locked}
                          onClick={() => setPlaying(level)}
                          aria-label={`Level ${level}${locked ? ", locked" : done ? `, ${s} stars` : ""}`}
                          className={`flex items-center justify-center rounded-full font-bold transition-transform active:scale-95 ${
                            isCurrent
                              ? "h-[76px] w-[76px] bg-coral text-[24px] text-white shadow-[0_6px_0_#c94b3f] ring-8 ring-coral/15"
                              : done
                                ? "h-16 w-16 bg-seal text-white shadow-[0_5px_0_#334d63]"
                                : "h-16 w-16 bg-surface-2 text-muted shadow-[0_5px_0_#0f2135]"
                          }`}
                        >
                          {locked ? (
                            <IconLock size={22} />
                          ) : done ? (
                            <span className="flex flex-col items-center leading-none">
                              <span className="text-[19px]">{level}</span>
                              <IconCheck size={14} strokeWidth={2.5} className="mt-0.5 opacity-80" />
                            </span>
                          ) : (
                            level
                          )}
                        </button>
                        <span className="mt-2.5 h-3.5">{done && <Stars count={s} size={13} />}</span>
                      </li>
                    );
                  })}
                </ol>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
