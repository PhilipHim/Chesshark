"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { useLiveQuery } from "dexie-react-hooks";
import { Board } from "@/components/Board";
import { BoardLayout, Button, IconButton, PageHeader, Panel, Section, Toggle } from "@/components/ui";
import { IconCheck, IconChevronLeft, IconChevronRight, IconFirst, IconWarning } from "@/components/icons";
import { courseBySlug } from "@/content";
import type { Course, OpeningLine } from "@/content/types";
import { db } from "@/lib/db";
import { useMyOpenings } from "@/lib/myOpenings";

export function CourseView({ slug }: { slug: string }) {
  const course = courseBySlug(slug)!;
  const [active, setActive] = useState<{ line: OpeningLine; mode: "view" | "train"; key: number } | null>(null);
  const done = useLiveQuery(
    async () => new Set((await db.lessons.toArray()).filter((l) => l.done).map((l) => l.id)),
    [],
  );
  const [mine, toggleMine] = useMyOpenings();

  if (active) {
    return (
      <LinePlayer
        key={active.key}
        course={course}
        line={active.line}
        mode={active.mode}
        onBack={() => setActive(null)}
        onRestart={() => setActive({ ...active, key: active.key + 1 })}
      />
    );
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title={course.name}
        subtitle={`Du spielst ${course.side === "w" ? "Weiß" : "Schwarz"}. ${course.tagline}`}
        back={{ href: "/lernen", label: "Lernen" }}
      />

      <div className="grid gap-x-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <p className="mb-6 text-[16px] leading-relaxed">{course.about}</p>
          <Section title="Varianten">
            <Panel className="divide-y divide-line overflow-hidden">
              {course.lines.map((line) => {
                const trap = line.kind === "trap";
                const isDone = done?.has(line.id);
                return (
                  <div key={line.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                          trap ? "bg-coral/15 text-coral" : isDone ? "bg-seal text-white" : "bg-surface-2 text-muted"
                        }`}
                      >
                        {trap ? (
                          <IconWarning size={15} />
                        ) : isDone ? (
                          <IconCheck size={15} strokeWidth={2.5} />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{line.name}</p>
                        {line.intro && <p className="mt-1 text-[14px] leading-snug text-muted">{line.intro}</p>}
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" onClick={() => setActive({ line, mode: "view", key: Date.now() })}>
                            Ansehen
                          </Button>
                          {!trap && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => setActive({ line, mode: "train", key: Date.now() })}
                            >
                              Üben
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </Panel>
          </Section>
        </div>

        <div className="lg:pt-1">
          <Section title="Die wichtigsten Ideen">
            <Panel className="p-4">
              <ol className="space-y-3 text-[15px] leading-snug">
                {course.plans.map((p, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="tabular w-4 shrink-0 font-mono text-[13px] leading-[1.45rem] text-muted">{i + 1}</span>
                    <span>{p}</span>
                  </li>
                ))}
              </ol>
            </Panel>
          </Section>
          <Panel>
            <Toggle
              label="Gehört zu meinen Eröffnungen"
              checked={!!mine?.includes(course.slug)}
              onChange={(v) => toggleMine(course.slug, v)}
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}

function LinePlayer({
  course,
  line,
  mode,
  onBack,
  onRestart,
}: {
  course: Course;
  line: OpeningLine;
  mode: "view" | "train";
  onBack: () => void;
  onRestart: () => void;
}) {
  const positions = useMemo(() => {
    const chess = new Chess();
    const out = [{ fen: chess.fen(), from: "", to: "" }];
    for (const s of line.steps) {
      const m = chess.move(s.san);
      out.push({ fen: chess.fen(), from: m.from, to: m.to });
    }
    return out;
  }, [line]);

  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const finished = idx >= line.steps.length;
  const learnerTurn = (i: number) => (i % 2 === 0 ? "w" : "b") === course.side;

  // In training, the opponent's moves are played automatically
  useEffect(() => {
    if (mode !== "train" || finished || learnerTurn(idx)) return;
    const t = setTimeout(() => setIdx((i) => i + 1), 550);
    return () => clearTimeout(t);
  }, [idx, mode, finished]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode === "train" && finished) {
      void db.lessons.put({ id: line.id, done: mistakes <= 1, at: Date.now() });
    }
  }, [finished, mode, line.id, mistakes]);

  useEffect(() => {
    if (mode !== "view") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setIdx((i) => Math.min(line.steps.length, i + 1));
      if (e.key === "ArrowLeft") setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, line.steps.length]);

  const step = idx > 0 ? line.steps[idx - 1] : null;
  const cur = positions[idx];

  const onMove = (from: string, to: string, promotion?: string) => {
    if (finished || !learnerTurn(idx)) return false;
    const chess = new Chess(cur.fen);
    let m;
    try {
      m = chess.move({ from, to, promotion });
    } catch {
      return false;
    }
    const expected = line.steps[idx].san;
    if (m.san === expected) {
      setWrong(null);
      setIdx(idx + 1);
      return true;
    }
    setMistakes((n) => n + 1);
    setWrong(`${m.san} ist hier nicht der Zug dieser Variante. Überleg nochmal, was der Plan ist.`);
    return false;
  };

  return (
    <div>
      <PageHeader
        title={line.name}
        subtitle={mode === "train" ? "Üben: spiel die Züge deiner Seite" : "Ansehen: Zug für Zug erklärt"}
        back={{ onClick: onBack, label: course.name }}
      />
      <BoardLayout
        board={
          <Board
            id={`line-${line.id}`}
            fen={cur.fen}
            orientation={course.side === "w" ? "white" : "black"}
            highlight={cur.from ? { from: cur.from, to: cur.to } : null}
            onMove={mode === "train" ? onMove : undefined}
          />
        }
        panel={
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-seal transition-[width]"
                  style={{ width: `${(idx / line.steps.length) * 100}%` }}
                />
              </div>
              <span className="tabular font-mono text-[13px] text-muted">
                {idx}/{line.steps.length}
              </span>
            </div>

            <Panel className="min-h-36 p-4 text-[15px] leading-relaxed">
              {mode === "train" && !finished && learnerTurn(idx) && (
                <p className="mb-2 font-semibold">Du bist am Zug.</p>
              )}
              {wrong && <p className="mb-2 text-bad">{wrong}</p>}
              {step ? (
                <>
                  <p className="font-mono text-[17px] font-semibold">
                    {Math.ceil(idx / 2)}
                    {idx % 2 === 1 ? "." : "..."} {step.san}
                  </p>
                  {step.note && <p className="mt-1.5">{step.note}</p>}
                </>
              ) : (
                <p className="text-muted">{line.intro || "Ausgangsstellung."}</p>
              )}
              {finished && mode === "train" && (
                <p className="mt-3 border-t border-line pt-3 font-semibold">
                  {mistakes === 0 ? "Perfekt, ohne Fehler." : `Geschafft mit ${mistakes} Fehler${mistakes === 1 ? "" : "n"}.`}
                  {mistakes > 1 && <span className="font-normal text-muted"> Wiederhole die Variante, bis sie sitzt.</span>}
                </p>
              )}
            </Panel>

            {mode === "view" ? (
              <div className="flex gap-2">
                <IconButton label="Zum Anfang" onClick={() => setIdx(0)} disabled={idx === 0}>
                  <IconFirst />
                </IconButton>
                <IconButton label="Zug zurück" onClick={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0}>
                  <IconChevronLeft />
                </IconButton>
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => setIdx(Math.min(line.steps.length, idx + 1))}
                  disabled={finished}
                >
                  Weiter <IconChevronRight size={18} />
                </Button>
              </div>
            ) : finished ? (
              <Button className="w-full" onClick={onRestart}>
                Nochmal üben
              </Button>
            ) : (
              <Button
                className="w-full"
                onClick={() => {
                  if (learnerTurn(idx)) {
                    setMistakes((n) => n + 1);
                    setIdx(idx + 1);
                  }
                }}
              >
                Zug zeigen
              </Button>
            )}
          </div>
        }
      />
    </div>
  );
}
