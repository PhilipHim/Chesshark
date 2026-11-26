"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { useLiveQuery } from "dexie-react-hooks";
import { Board } from "@/components/Board";
import { courseBySlug } from "@/content";
import type { Course, OpeningLine } from "@/content/types";
import { db } from "@/lib/db";

export function CourseView({ slug }: { slug: string }) {
  const course = courseBySlug(slug)!;
  const [active, setActive] = useState<{ line: OpeningLine; mode: "view" | "train" } | null>(null);
  const done = useLiveQuery(async () => new Set((await db.lessons.toArray()).filter((l) => l.done).map((l) => l.id)), []);

  if (active) {
    return <LinePlayer course={course} line={active.line} mode={active.mode} onBack={() => setActive(null)} />;
  }

  return (
    <div className="safe-top space-y-4 px-4 pb-4">
      <Link href="/lernen" className="text-sm text-muted">
        ‹ Lernen
      </Link>
      <div>
        <h1 className="text-2xl font-bold">{course.name}</h1>
        <p className="text-sm text-muted">
          Du spielst {course.side === "w" ? "Weiß" : "Schwarz"} · {course.tagline}
        </p>
      </div>
      <p className="text-sm leading-relaxed">{course.about}</p>

      <section className="rounded-xl bg-panel p-4">
        <h2 className="mb-2 font-bold">Die wichtigsten Ideen</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {course.plans.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold">Varianten</h2>
        {course.lines.map((line) => (
          <div key={line.id} className={`rounded-xl p-4 ${line.kind === "trap" ? "bg-[#3a2a1d]" : "bg-panel"}`}>
            <div className="flex items-start gap-2">
              <span>{line.kind === "trap" ? "⚠️" : done?.has(line.id) ? "✅" : "♟"}</span>
              <div className="flex-1">
                <div className="font-semibold">{line.name}</div>
                {line.intro && <p className="mt-1 text-sm text-muted">{line.intro}</p>}
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => setActive({ line, mode: "view" })} className="flex-1 rounded-lg bg-panel-2 py-2.5 text-sm font-semibold">
                Ansehen
              </button>
              {line.kind !== "trap" && (
                <button onClick={() => setActive({ line, mode: "train" })} className="flex-1 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white">
                  Üben
                </button>
              )}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function LinePlayer({ course, line, mode, onBack }: { course: Course; line: OpeningLine; mode: "view" | "train"; onBack: () => void }) {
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
    <div className="safe-top px-3 pb-4">
      <div className="mb-2 flex items-center justify-between">
        <button onClick={onBack} className="text-sm text-muted">
          ‹ {course.name}
        </button>
        <span className="text-xs text-muted">
          {mode === "train" ? "Üben" : "Ansehen"} · {idx}/{line.steps.length}
        </span>
      </div>
      <h2 className="mb-2 font-bold">{line.name}</h2>
      <Board
        id={`line-${line.id}`}
        fen={cur.fen}
        orientation={course.side === "w" ? "white" : "black"}
        highlight={cur.from ? { from: cur.from, to: cur.to } : null}
        onMove={mode === "train" ? onMove : undefined}
      />

      <div className="mt-3 min-h-28 rounded-xl bg-panel p-4 text-sm leading-relaxed">
        {mode === "train" && !finished && learnerTurn(idx) && (
          <p className="mb-2 font-semibold text-accent">Du bist am Zug. Spiel den Zug der Variante.</p>
        )}
        {wrong && <p className="mb-2 text-[#ff9c90]">{wrong}</p>}
        {step ? (
          <>
            <p className="font-bold">
              {Math.ceil(idx / 2)}
              {idx % 2 === 1 ? "." : "..."} {step.san}
            </p>
            {step.note && <p className="mt-1">{step.note}</p>}
          </>
        ) : (
          <p className="text-muted">{line.intro || "Ausgangsstellung."}</p>
        )}
        {finished && mode === "train" && (
          <p className="mt-3 font-semibold text-accent">
            {mistakes === 0 ? "Perfekt, ohne Fehler!" : `Geschafft mit ${mistakes} Fehler${mistakes === 1 ? "" : "n"}.`}
            {mistakes > 1 && " Wiederhole die Variante, bis sie sitzt."}
          </p>
        )}
      </div>

      <div className="mt-2 flex gap-1">
        <button onClick={() => { setIdx(0); setWrong(null); setMistakes(0); }} className="flex-1 rounded-lg bg-panel-2 py-3">
          ⏮
        </button>
        {mode === "view" ? (
          <>
            <button onClick={() => setIdx(Math.max(0, idx - 1))} className="flex-1 rounded-lg bg-panel-2 py-3">
              ◀
            </button>
            <button onClick={() => setIdx(Math.min(line.steps.length, idx + 1))} className="flex-[2] rounded-lg bg-accent py-3 font-bold text-white">
              Weiter ▶
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              if (!finished && learnerTurn(idx)) {
                setMistakes((n) => n + 1);
                setIdx(idx + 1);
              }
            }}
            className="flex-[2] rounded-lg bg-panel-2 py-3 text-sm"
          >
            Zug zeigen
          </button>
        )}
      </div>
    </div>
  );
}
