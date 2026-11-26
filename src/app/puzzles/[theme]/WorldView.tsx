"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import { LEVEL_COUNT, passedCount, themeById, unlockedLevel } from "@/lib/puzzles";
import { PageHeader } from "@/components/ui";
import { IconCheck, IconLock, IconStar } from "@/components/icons";
import { LevelSession } from "./LevelSession";

const CHAPTERS = [1, 2, 3, 4];
const PER_CHAPTER = LEVEL_COUNT / CHAPTERS.length;
/** Horizontal offsets of the winding path, in node widths */
const WAVE = [0, 0.75, 1.15, 0.75, 0, -0.75, -1.15, -0.75];

function Stars({ count, size = 14 }: { count: number; size?: number }) {
  return (
    <span className="flex gap-0.5" aria-label={`${count} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <IconStar key={i} size={size} filled={i < count} className={i < count ? "text-white" : "text-seal/50"} />
      ))}
    </span>
  );
}

export function WorldView({ themeId }: { themeId: string }) {
  const theme = themeById(themeId)!;
  const progress = useLiveQuery(() => db.themeProgress.get(themeId), [themeId]);
  const [playing, setPlaying] = useState<number | null>(null);
  const [session, setSession] = useState(0);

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

  return (
    <div>
      <PageHeader
        title={theme.name}
        back={{ href: "/puzzles", label: "Puzzles" }}
        actions={
          <span className="tabular flex items-center gap-3 font-mono text-[15px]">
            <span>
              {passed}/{LEVEL_COUNT}
            </span>
            <span className="flex items-center gap-1">
              <IconStar size={15} filled /> {totalStars}
            </span>
          </span>
        }
      />

      <div>
        <ol className="mx-auto w-full max-w-md pb-10 pt-4">
          {CHAPTERS.map((chapter, c) => {
            const from = c * PER_CHAPTER + 1;
            return (
              <li key={chapter} className="mb-5">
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
                        <button
                          disabled={locked}
                          onClick={() => setPlaying(level)}
                          aria-label={`Level ${level}${locked ? ", locked" : done ? `, ${s} stars` : ""}`}
                          className={`flex items-center justify-center rounded-full font-bold transition-transform active:scale-95 ${
                            isCurrent
                              ? "h-[76px] w-[76px] bg-coral text-[24px] text-white shadow-[0_6px_0_#c94b3f] ring-8 ring-coral/15"
                              : done
                                ? "h-16 w-16 bg-seal text-white shadow-[0_5px_0_#061f3a]"
                                : "h-16 w-16 bg-surface-2 text-muted shadow-[0_5px_0_#1d4f80]"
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
