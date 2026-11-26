"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, setSetting, type GameRecord } from "@/lib/db";
import { importPgn, syncChessCom } from "@/lib/games";
import { useRouter } from "next/navigation";

const TIME_LABEL: Record<string, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Schnell",
  daily: "Täglich",
  importiert: "Importiert",
};

function outcome(g: GameRecord): { label: string; cls: string } {
  if (g.result === "½-½") return { label: "Remis", cls: "bg-[#5a5853]" };
  if (!g.userColor) return { label: g.result, cls: "bg-[#5a5853]" };
  const won = (g.result === "1-0" && g.userColor === "w") || (g.result === "0-1" && g.userColor === "b");
  return won ? { label: "Sieg", cls: "bg-accent" } : { label: "Niederlage", cls: "bg-[#c33a2c]" };
}

export default function GamesPage() {
  const user = useLiveQuery(() => db.settings.get("chesscomUser"), [])?.value;
  const loaded = useLiveQuery(() => db.settings.get("chesscomUser").then(() => true), []);
  const games = useLiveQuery(() => db.games.orderBy("endTime").reverse().limit(150).toArray(), []);
  const analysed = useLiveQuery(async () => new Set(await db.analyses.toCollection().primaryKeys()), []);
  const [status, setStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const autoSynced = useRef(false);

  const sync = async (months?: number) => {
    setSyncing(true);
    setStatus(null);
    try {
      const n = await syncChessCom({ months });
      setStatus(n > 0 ? `${n} neue Partie${n === 1 ? "" : "n"} geladen` : "Alles aktuell");
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (user && !autoSynced.current) {
      autoSynced.current = true;
      void sync();
    }
  }, [user]);

  if (loaded && !user) return <Onboarding />;

  return (
    <div className="safe-top px-4">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Partien</h1>
          {user && (
            <Link href="/einstellungen" className="text-sm text-muted">
              chess.com: <span className="text-text">{user}</span>
            </Link>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowPaste(true)}
            className="rounded-lg bg-panel-2 px-3 py-2 text-sm font-semibold"
          >
            + PGN
          </button>
          <button
            onClick={() => sync()}
            disabled={syncing}
            className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {syncing ? "Lädt…" : "Aktualisieren"}
          </button>
        </div>
      </header>

      {status && <p className="mb-3 rounded-lg bg-panel px-3 py-2 text-sm text-muted">{status}</p>}

      <ul className="space-y-2">
        {games?.map((g) => {
          const o = outcome(g);
          const opp = g.userColor === "w" ? g.black : g.userColor === "b" ? g.white : `${g.white} – ${g.black}`;
          const oppElo = g.userColor === "w" ? g.blackElo : g.userColor === "b" ? g.whiteElo : undefined;
          return (
            <li key={g.id}>
              <Link href={`/partie?id=${encodeURIComponent(g.id)}`} className="flex items-center gap-3 rounded-xl bg-panel p-3 active:bg-panel-2">
                <span
                  className={`h-8 w-8 shrink-0 rounded-md border border-line ${
                    g.userColor === "b" ? "bg-[#3a3835]" : "bg-[#f0eee9]"
                  }`}
                  title={g.userColor === "b" ? "Du hattest Schwarz" : "Du hattest Weiß"}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">
                    {opp} {oppElo ? <span className="font-normal text-muted">({oppElo})</span> : null}
                  </div>
                  <div className="truncate text-xs text-muted">
                    {TIME_LABEL[g.timeClass ?? ""] ?? g.timeClass} · {new Date(g.endTime).toLocaleDateString("de-DE")}
                    {g.opening ? ` · ${g.opening}` : ""}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`rounded px-2 py-0.5 text-xs font-bold text-white ${o.cls}`}>{o.label}</span>
                  {analysed?.has(g.id) && <span className="text-[10px] text-accent">analysiert</span>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {games && games.length === 0 && !syncing && (
        <div className="mt-10 text-center text-muted">
          <p>Noch keine Partien gefunden.</p>
          <p className="mt-1 text-sm">Spiel eine Partie auf chess.com oder füge eine PGN ein.</p>
        </div>
      )}

      {games && games.length > 0 && (
        <button onClick={() => sync(24)} disabled={syncing} className="mt-4 w-full rounded-xl py-3 text-sm text-muted">
          Ältere Partien laden
        </button>
      )}

      {showPaste && <PasteDialog onClose={() => setShowPaste(false)} />}
    </div>
  );
}

function Onboarding() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const n = name.trim();
    if (!n) return;
    setBusy(true);
    setError(null);
    try {
      await setSetting("chesscomUser", n);
      await syncChessCom();
    } catch (e) {
      await db.settings.delete("chesscomUser");
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="safe-top flex min-h-[80dvh] flex-col justify-center px-6">
      <div className="mb-6 text-6xl">♞</div>
      <h1 className="text-3xl font-bold">Willkommen bei Chesser</h1>
      <p className="mt-2 text-muted">
        Gib deinen chess.com-Benutzernamen ein. Deine Partien werden automatisch geladen. Ein Passwort ist nicht nötig.
      </p>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && save()}
        placeholder="chess.com-Benutzername"
        autoCapitalize="none"
        autoCorrect="off"
        className="mt-6 rounded-xl border border-line bg-panel px-4 py-3 text-lg outline-none focus:border-accent"
      />
      {error && <p className="mt-2 text-sm text-[#ff7769]">{error}</p>}
      <button
        onClick={save}
        disabled={busy || !name.trim()}
        className="mt-4 rounded-xl bg-accent py-3 text-lg font-bold text-white disabled:opacity-50"
      >
        {busy ? "Lade Partien…" : "Los geht's"}
      </button>
    </div>
  );
}

function PasteDialog({ onClose }: { onClose: () => void }) {
  const [pgn, setPgn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const submit = async () => {
    try {
      const id = await importPgn(pgn);
      router.push(`/partie?id=${encodeURIComponent(id)}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const paste = async () => {
    try {
      setPgn(await navigator.clipboard.readText());
    } catch {
      setError("Zwischenablage nicht erlaubt. Bitte manuell einfügen.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={onClose}>
      <div
        className="mx-auto w-full max-w-xl rounded-t-2xl bg-panel p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold">Partie einfügen</h2>
        <p className="mt-1 text-sm text-muted">
          Für Partien gegen Bots oder den Coach: In der chess.com-App die Partie öffnen, auf Teilen und dann auf PGN
          kopieren tippen und hier einfügen.
        </p>
        <textarea
          value={pgn}
          onChange={(e) => setPgn(e.target.value)}
          rows={7}
          placeholder="1. d4 d5 2. Bf4 ..."
          className="mt-3 w-full rounded-lg border border-line bg-bg p-3 font-mono text-xs outline-none focus:border-accent"
        />
        {error && <p className="mt-1 text-sm text-[#ff7769]">{error}</p>}
        <div className="mt-3 flex gap-2">
          <button onClick={paste} className="flex-1 rounded-lg bg-panel-2 py-3 font-semibold">
            Einfügen
          </button>
          <button onClick={submit} disabled={!pgn.trim()} className="flex-1 rounded-lg bg-accent py-3 font-bold text-white disabled:opacity-50">
            Analysieren
          </button>
        </div>
      </div>
    </div>
  );
}
