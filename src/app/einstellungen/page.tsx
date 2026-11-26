"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getSetting, setSetting } from "@/lib/db";
import { syncChessCom } from "@/lib/games";
import { DEPTHS, type DepthKey } from "@/lib/analyze";
import { Button, PageHeader, Panel, Section } from "@/components/ui";
import { IconCheck } from "@/components/icons";

const DEPTH_LABEL: Record<DepthKey, { name: string; detail: string }> = {
  schnell: { name: "Schnell", detail: "Tiefe 12. Gut für einen ersten Überblick." },
  normal: { name: "Normal", detail: "Tiefe 16. Der beste Kompromiss." },
  gruendlich: { name: "Gründlich", detail: "Tiefe 20. Genauer, dauert deutlich länger." },
};

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [depth, setDepth] = useState<DepthKey>("normal");
  const [msg, setMsg] = useState<string | null>(null);
  const games = useLiveQuery(() => db.games.count(), []);
  const analyses = useLiveQuery(() => db.analyses.count(), []);
  const solved = useLiveQuery(() => db.puzzleAttempts.filter((a) => a.success).count(), []);
  const levels = useLiveQuery(
    async () => (await db.themeProgress.toArray()).reduce((s, p) => s + p.stars.filter((x) => x > 0).length, 0),
    [],
  );

  useEffect(() => {
    let alive = true;
    Promise.all([getSetting("chesscomUser"), getSetting("depth")]).then(([u, d]) => {
      if (!alive) return;
      setName(u ?? "");
      setDepth((d as DepthKey) ?? "normal");
    });
    return () => {
      alive = false;
    };
  }, []);

  const saveUser = async () => {
    const n = name.trim();
    if (!n) return;
    const prev = await getSetting("chesscomUser");
    if (prev?.toLowerCase() !== n.toLowerCase()) await setSetting("fetchedArchives", "[]");
    await setSetting("chesscomUser", n);
    setMsg("Lade Partien...");
    try {
      const added = await syncChessCom();
      setMsg(`Gespeichert. ${added} neue Partien geladen.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  const stats = [
    { label: "Partien", value: games },
    { label: "Analysiert", value: analyses },
    { label: "Puzzles gelöst", value: solved },
    { label: "Level geschafft", value: levels },
  ];

  return (
    <div className="max-w-2xl">
      <PageHeader title="Profil" />

      <Section title="chess.com">
        <Panel className="p-4">
          <label htmlFor="user" className="text-[13px] font-semibold text-muted">
            Benutzername
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="user"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveUser()}
              autoCapitalize="none"
              autoCorrect="off"
              className="h-11 min-w-0 flex-1 rounded-xl bg-canvas px-3.5 outline-none ring-1 ring-line focus:ring-2 focus:ring-coral"
            />
            <Button variant="primary" onClick={saveUser}>
              Speichern
            </Button>
          </div>
          {msg && <p className="mt-2 text-[14px] text-muted">{msg}</p>}
        </Panel>
      </Section>

      <Section title="Statistik">
        <Panel className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
          {stats.map((s) => (
            <div key={s.label} className="px-4 py-3.5">
              <p className="tabular font-mono text-[24px] font-semibold">{s.value ?? "0"}</p>
              <p className="text-[13px] text-muted">{s.label}</p>
            </div>
          ))}
        </Panel>
      </Section>

      <Section title="Analyse-Tiefe">
        <Panel className="divide-y divide-line overflow-hidden" >
          {(Object.keys(DEPTHS) as DepthKey[]).map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={depth === k}
              onClick={async () => {
                setDepth(k);
                await setSetting("depth", k);
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60"
            >
              <div className="flex-1">
                <p className="font-semibold">{DEPTH_LABEL[k].name}</p>
                <p className="text-[14px] text-muted">{DEPTH_LABEL[k].detail}</p>
              </div>
              {depth === k && <IconCheck size={20} className="text-coral" />}
            </button>
          ))}
        </Panel>
      </Section>

      <Section title="Als App installieren">
        <Panel className="p-4 text-[15px] leading-relaxed text-muted">
          <p>
            <span className="font-semibold text-ink">iPhone und iPad: </span>
            In Safari auf Teilen tippen, dann auf „Zum Home-Bildschirm“.
          </p>
          <p className="mt-2">
            <span className="font-semibold text-ink">Mac: </span>
            In Safari im Menü Ablage „Zum Dock hinzufügen“ wählen.
          </p>
        </Panel>
      </Section>

      <Button
        variant="ghost"
        className="text-bad"
        onClick={async () => {
          if (!confirm("Alle Analysen und Erklärungen löschen? Partien und Puzzle-Fortschritt bleiben.")) return;
          await db.analyses.clear();
          await db.explanations.clear();
          setMsg("Analysen gelöscht.");
        }}
      >
        Analysen zurücksetzen
      </Button>
    </div>
  );
}
