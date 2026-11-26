"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getSetting, setSetting } from "@/lib/db";
import { syncChessCom } from "@/lib/games";
import { DEPTHS, type DepthKey } from "@/lib/analyze";
import { getPuzzleRating } from "@/lib/puzzles";

const DEPTH_LABEL: Record<DepthKey, string> = {
  schnell: "Schnell (Tiefe 12)",
  normal: "Normal (Tiefe 16)",
  gruendlich: "Gründlich (Tiefe 20, langsam)",
};

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [depth, setDepth] = useState<DepthKey>("normal");
  const [msg, setMsg] = useState<string | null>(null);
  const games = useLiveQuery(() => db.games.count(), []);
  const analyses = useLiveQuery(() => db.analyses.count(), []);
  const puzzles = useLiveQuery(() => db.puzzleAttempts.count(), []);
  const [rating, setRating] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      setName((await getSetting("chesscomUser")) ?? "");
      setDepth(((await getSetting("depth")) as DepthKey) ?? "normal");
      setRating(await getPuzzleRating());
    })();
  }, []);

  const saveUser = async () => {
    const n = name.trim();
    if (!n) return;
    const prev = await getSetting("chesscomUser");
    if (prev?.toLowerCase() !== n.toLowerCase()) await setSetting("fetchedArchives", "[]");
    await setSetting("chesscomUser", n);
    setMsg("Lade Partien…");
    try {
      const added = await syncChessCom();
      setMsg(`Gespeichert, ${added} neue Partien geladen.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <div className="safe-top space-y-4 px-4">
      <h1 className="text-2xl font-bold">Profil</h1>

      <section className="rounded-xl bg-panel p-4">
        <h2 className="mb-2 font-semibold">chess.com-Benutzername</h2>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            className="min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 py-2 outline-none focus:border-accent"
          />
          <button onClick={saveUser} className="rounded-lg bg-accent px-4 font-semibold text-white">
            Speichern
          </button>
        </div>
        {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
      </section>

      <section className="rounded-xl bg-panel p-4">
        <h2 className="mb-2 font-semibold">Analyse-Tiefe</h2>
        <div className="space-y-1">
          {(Object.keys(DEPTHS) as DepthKey[]).map((k) => (
            <label key={k} className="flex items-center gap-3 rounded-lg px-2 py-2 active:bg-panel-2">
              <input
                type="radio"
                checked={depth === k}
                onChange={async () => {
                  setDepth(k);
                  await setSetting("depth", k);
                }}
                className="accent-[#81b64c]"
              />
              {DEPTH_LABEL[k]}
            </label>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-panel p-4 text-sm">
        <h2 className="mb-2 font-semibold">Statistik</h2>
        <p>Partien gespeichert: {games ?? "–"}</p>
        <p>Partien analysiert: {analyses ?? "–"}</p>
        <p>Puzzles versucht: {puzzles ?? "–"}</p>
        <p>Puzzle-Wertung: {rating ?? "–"}</p>
      </section>

      <section className="rounded-xl bg-panel p-4 text-sm text-muted">
        <h2 className="mb-1 font-semibold text-text">App aufs iPhone holen</h2>
        In Safari öffnen, unten auf Teilen tippen und dann auf „Zum Home-Bildschirm“. Danach startet Chesser wie eine
        normale App.
      </section>

      <button
        onClick={async () => {
          if (!confirm("Alle Analysen und Erklärungen löschen? Partien und Puzzle-Fortschritt bleiben.")) return;
          await db.analyses.clear();
          await db.explanations.clear();
          setMsg("Analysen gelöscht.");
        }}
        className="w-full rounded-xl bg-panel py-3 text-sm text-[#ff7769]"
      >
        Analysen zurücksetzen
      </button>
    </div>
  );
}
