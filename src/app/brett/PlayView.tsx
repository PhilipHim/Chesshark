"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { BOT_LEVELS } from "@/lib/bot";
import { Button, PageHeader, Panel, Section, Segmented, Toggle } from "@/components/ui";
import { IconBoard, IconCpu } from "@/components/icons";
import { usePrefs } from "./shared";
import { BotGame } from "./BotGame";
import { FreeBoard } from "./FreeBoard";

type Mode = "bot" | "free";

export function PlayView() {
  const fenParam = useSearchParams().get("fen");
  const [prefs, setPref] = usePrefs();
  const [tab, setTab] = useState<Mode>(fenParam ? "free" : "bot");
  const [running, setRunning] = useState<{ mode: Mode; color: "w" | "b"; key: number } | null>(
    fenParam ? { mode: "free", color: "w", key: 0 } : null,
  );

  if (running && prefs) {
    const exit = () => setRunning(null);
    return running.mode === "bot" ? (
      <BotGame
        key={running.key}
        bot={BOT_LEVELS[prefs.botLevel - 1] ?? BOT_LEVELS[2]}
        userColor={running.color}
        prefs={prefs}
        onExit={exit}
        onRestart={() => setRunning({ ...running, key: running.key + 1 })}
      />
    ) : (
      <FreeBoard initialFen={fenParam} prefs={prefs} setPref={setPref} onExit={exit} />
    );
  }

  if (!prefs) return null;
  const bot = BOT_LEVELS[prefs.botLevel - 1] ?? BOT_LEVELS[2];

  const start = (mode: Mode) => {
    const color =
      prefs.botColor === "random" ? (Math.random() < 0.5 ? "w" : "b") : prefs.botColor;
    setRunning({ mode, color, key: Date.now() });
  };

  return (
    <div className="max-w-3xl">
      <PageHeader title="Spielen" subtitle="Stockfish läuft direkt auf deinem Gerät, auch ohne Internet." />

      <div className="mb-6 grid grid-cols-2 gap-3">
        {(
          [
            { id: "bot", title: "Gegen Bot", text: "Acht Stärkestufen", Icon: IconCpu },
            { id: "free", title: "Freies Brett", text: "Beide Seiten, mit Engine", Icon: IconBoard },
          ] as const
        ).map(({ id, title, text, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`rounded-2xl p-4 text-left transition-colors ${
              tab === id ? "bg-surface-2 ring-2 ring-[#6f8ca4]" : "bg-surface hover:bg-surface-2"
            }`}
          >
            <Icon size={26} className={tab === id ? "text-ink" : "text-muted"} />
            <p className="mt-3 text-[17px] font-semibold">{title}</p>
            <p className="text-[14px] text-muted">{text}</p>
          </button>
        ))}
      </div>

      {tab === "bot" ? (
        <>
          <Section title="Stärke">
            <Panel className="p-4">
              <div className="flex items-baseline justify-between">
                <p className="text-[20px] font-bold">{bot.name}</p>
                <p className="tabular font-mono text-[14px] text-muted">Stufe {bot.level}/8</p>
              </div>
              <p className="mt-0.5 text-[15px] text-muted">{bot.about}</p>
              <div className="mt-4 grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Stärke">
                {BOT_LEVELS.map((b) => (
                  <button
                    key={b.level}
                    role="radio"
                    aria-checked={b.level === bot.level}
                    aria-label={`Stufe ${b.level}: ${b.name}`}
                    onClick={() => setPref("botLevel", b.level)}
                    className={`tabular h-11 rounded-lg font-mono text-[15px] font-semibold transition-colors ${
                      b.level === bot.level
                        ? "bg-coral text-white"
                        : b.level < bot.level
                          ? "bg-seal/70 text-ink"
                          : "bg-surface-2 text-muted"
                    }`}
                  >
                    {b.level}
                  </button>
                ))}
              </div>
            </Panel>
          </Section>

          <Section title="Deine Farbe">
            <Segmented
              value={prefs.botColor}
              onChange={(v) => setPref("botColor", v)}
              options={[
                { value: "w", label: "Weiß" },
                { value: "random", label: "Zufall" },
                { value: "b", label: "Schwarz" },
              ]}
            />
          </Section>

          <Section title="Optionen">
            <Panel className="divide-y divide-line">
              <Toggle label="Tipps erlauben" checked={prefs.allowHints} onChange={(v) => setPref("allowHints", v)} />
              <Toggle
                label="Zurücknehmen erlauben"
                checked={prefs.allowTakeback}
                onChange={(v) => setPref("allowTakeback", v)}
              />
            </Panel>
          </Section>
        </>
      ) : (
        <Section title="Anzeige">
          <Panel className="divide-y divide-line">
            <Toggle label="Bewertungsbalken" checked={prefs.showEval} onChange={(v) => setPref("showEval", v)} />
            <Toggle label="Besten Zug als Pfeil" checked={prefs.showArrow} onChange={(v) => setPref("showArrow", v)} />
            <Toggle label="Engine-Varianten" checked={prefs.showLines} onChange={(v) => setPref("showLines", v)} />
          </Panel>
        </Section>
      )}

      <Button variant="primary" size="lg" className="w-full sm:w-auto sm:min-w-60" onClick={() => start(tab)}>
        {tab === "bot" ? "Partie starten" : "Brett öffnen"}
      </Button>
    </div>
  );
}
