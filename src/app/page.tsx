"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useRouter } from "next/navigation";
import { db, setSetting, type GameRecord } from "@/lib/db";
import { importPgn, syncChessCom } from "@/lib/games";
import { Button, PageHeader, Panel } from "@/components/ui";
import { IconChevronRight, IconPlus, IconRefresh } from "@/components/icons";

const TIME_LABEL: Record<string, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Schnell",
  daily: "Täglich",
  importiert: "Importiert",
};

function outcome(g: GameRecord): { label: string; tone: string } {
  if (g.result === "½-½" || g.result === "1/2-1/2") return { label: "Remis", tone: "bg-muted" };
  if (!g.userColor) return { label: g.result, tone: "bg-muted" };
  const won = (g.result === "1-0" && g.userColor === "w") || (g.result === "0-1" && g.userColor === "b");
  return won ? { label: "Sieg", tone: "bg-good" } : { label: "Niederlage", tone: "bg-bad" };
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
    <div>
      <PageHeader
        title="Partien"
        subtitle={
          user && (
            <span>
              chess.com <span className="text-ink">{user}</span>
              {status && <span> · {status}</span>}
            </span>
          )
        }
        actions={
          <>
            <Button size="sm" onClick={() => setShowPaste(true)} aria-label="PGN einfügen">
              <IconPlus size={18} />
              <span className="hidden sm:inline">PGN</span>
            </Button>
            <Button size="sm" variant="primary" onClick={() => sync()} disabled={syncing} aria-label="Partien aktualisieren">
              <IconRefresh size={18} className={syncing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{syncing ? "Lädt..." : "Aktualisieren"}</span>
            </Button>
          </>
        }
      />

      {games && games.length > 0 && (
        <Panel className="divide-y divide-line overflow-hidden">
          {games.map((g) => {
            const o = outcome(g);
            const opp = g.userColor === "w" ? g.black : g.userColor === "b" ? g.white : `${g.white} gegen ${g.black}`;
            const oppElo = g.userColor === "w" ? g.blackElo : g.userColor === "b" ? g.whiteElo : undefined;
            return (
              <Link
                key={g.id}
                href={`/partie?id=${encodeURIComponent(g.id)}`}
                className="flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface-2/60 md:grid md:grid-cols-[2rem_minmax(0,1.3fr)_minmax(0,1fr)_7rem_6.5rem_1rem] md:gap-4"
              >
                <span
                  className={`h-7 w-7 shrink-0 rounded-md ${
                    g.userColor === "b" ? "bg-[#0e2033] ring-1 ring-line" : "bg-[#e9eef3]"
                  }`}
                  title={g.userColor === "b" ? "Du hattest Schwarz" : "Du hattest Weiß"}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {opp} {oppElo ? <span className="tabular font-normal text-muted">{oppElo}</span> : null}
                  </p>
                  <p className="truncate text-[13px] text-muted md:hidden">
                    {TIME_LABEL[g.timeClass ?? ""] ?? g.timeClass} · {new Date(g.endTime).toLocaleDateString("de-DE")}
                    {g.opening ? ` · ${g.opening}` : ""}
                  </p>
                </div>
                <p className="hidden truncate text-[14px] text-muted md:block">{g.opening ?? ""}</p>
                <p className="tabular hidden text-[14px] text-muted md:block">
                  {TIME_LABEL[g.timeClass ?? ""] ?? g.timeClass} · {new Date(g.endTime).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}
                </p>
                <div className="flex shrink-0 flex-col items-end gap-0.5 md:items-start">
                  <span className="flex items-center gap-1.5 text-[14px] font-semibold">
                    <span className={`h-2 w-2 rounded-full ${o.tone}`} />
                    {o.label}
                  </span>
                  {analysed?.has(g.id) && <span className="text-[12px] text-muted">analysiert</span>}
                </div>
                <IconChevronRight size={16} className="hidden text-muted md:block" />
              </Link>
            );
          })}
        </Panel>
      )}

      {games && games.length === 0 && !syncing && (
        <Panel className="p-6 text-center">
          <p className="font-semibold">Noch keine Partien gefunden.</p>
          <p className="mt-1 text-[15px] text-muted">Spiel eine Partie auf chess.com oder füge eine PGN ein.</p>
        </Panel>
      )}

      {games && games.length > 0 && (
        <div className="mt-4 text-center">
          <Button variant="ghost" onClick={() => sync(24)} disabled={syncing}>
            Ältere Partien laden
          </Button>
        </div>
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
    <div className="flex min-h-[85dvh] items-center">
      <div className="mx-auto w-full max-w-md">
        <span className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-coral text-[40px] leading-none text-white">
          ♞
        </span>
        <h1 className="mt-6 text-[32px] font-bold leading-tight tracking-tight">Deine Partien, Zug für Zug erklärt.</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-muted">
          Gib deinen chess.com-Namen ein. Chesser lädt deine Partien und analysiert sie mit Stockfish. Ein Passwort
          brauchst du nicht.
        </p>
        <label className="mt-8 block text-[13px] font-semibold text-muted" htmlFor="cc-user">
          chess.com-Benutzername
        </label>
        <input
          id="cc-user"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          placeholder="z. B. hikaru"
          autoCapitalize="none"
          autoCorrect="off"
          className="mt-2 h-13 w-full rounded-xl bg-surface px-4 text-[17px] outline-none ring-1 ring-line placeholder:text-muted/60 focus:ring-2 focus:ring-coral"
        />
        {error && <p className="mt-2 text-[14px] text-bad">{error}</p>}
        <Button variant="primary" size="lg" className="mt-4 w-full" onClick={save} disabled={busy || !name.trim()}>
          {busy ? "Lade Partien..." : "Partien laden"}
        </Button>
      </div>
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
    <div className="fixed inset-0 z-50 flex items-end bg-[#050d18]/70 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-labelledby="paste-title"
        className="mx-auto w-full max-w-lg rounded-t-3xl bg-surface p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] md:rounded-3xl md:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="paste-title" className="text-[20px] font-bold">
          Partie einfügen
        </h2>
        <p className="mt-1 text-[14px] leading-snug text-muted">
          Für Partien gegen Bots oder den Coach: In der chess.com-App die Partie öffnen, auf Teilen und dann auf PGN
          kopieren tippen und hier einfügen.
        </p>
        <textarea
          value={pgn}
          onChange={(e) => setPgn(e.target.value)}
          rows={7}
          placeholder="1. d4 d5 2. Bf4 ..."
          className="mt-4 w-full rounded-xl bg-canvas p-3 font-mono text-[13px] outline-none ring-1 ring-line focus:ring-2 focus:ring-coral"
        />
        {error && <p className="mt-1 text-[14px] text-bad">{error}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={paste}>Aus Zwischenablage</Button>
          <Button variant="primary" onClick={submit} disabled={!pgn.trim()}>
            Analysieren
          </Button>
        </div>
      </div>
    </div>
  );
}
