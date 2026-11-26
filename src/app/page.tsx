"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useRouter } from "next/navigation";
import { db, setSetting, type GameRecord } from "@/lib/db";
import { importPgn, syncChessCom } from "@/lib/games";
import { claimChessCom } from "@/lib/account";
import { useFirstSync } from "@/lib/sync";
import { Button, PageHeader, Panel } from "@/components/ui";
import { IconChevronRight, IconPlus, IconRefresh } from "@/components/icons";

const TIME_LABEL: Record<string, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  daily: "Daily",
  importiert: "Imported",
};

function outcome(g: GameRecord): { letter: string; label: string; tone: string } {
  const draw = { letter: "D", label: "Draw", tone: "text-muted" };
  if (g.result === "½-½" || g.result === "1/2-1/2") return draw;
  if (!g.userColor) return { letter: "·", label: g.result, tone: "text-muted" };
  const won = (g.result === "1-0" && g.userColor === "w") || (g.result === "0-1" && g.userColor === "b");
  return won ? { letter: "W", label: "Win", tone: "text-coral" } : { letter: "L", label: "Loss", tone: "text-ink/70" };
}

export default function GamesPage() {
  const user = useLiveQuery(() => db.settings.get("chesscomUser"), [])?.value;
  const loaded = useLiveQuery(() => db.settings.get("chesscomUser").then(() => true), []);
  const games = useLiveQuery(() => db.games.orderBy("endTime").reverse().limit(150).toArray(), []);
  const [status, setStatus] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const autoSynced = useRef(false);
  const firstSynced = useFirstSync();

  const sync = async (months?: number) => {
    setSyncing(true);
    setStatus(null);
    try {
      const n = await syncChessCom({ months });
      setStatus(n > 0 ? `${n} new game${n === 1 ? "" : "s"}` : "Up to date");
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

  if (loaded && !user)
    return firstSynced ? (
      <Onboarding />
    ) : (
      <p className="flex min-h-[60dvh] items-center justify-center text-muted">Loading your data...</p>
    );

  return (
    <div>
      <PageHeader
        title="Games"
        subtitle={status ?? user}
        actions={
          <>
            <Button size="sm" onClick={() => setShowPaste(true)} aria-label="Paste PGN">
              <IconPlus size={18} />
              <span className="hidden sm:inline">PGN</span>
            </Button>
            <Button size="sm" variant="primary" onClick={() => sync()} disabled={syncing} aria-label="Refresh games">
              <IconRefresh size={18} className={syncing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{syncing ? "Loading..." : "Refresh"}</span>
            </Button>
          </>
        }
      />

      {games && games.length > 0 && (
        <Panel className="divide-y divide-line overflow-hidden">
          {games.map((g) => {
            const o = outcome(g);
            const opp = g.userColor === "w" ? g.black : g.userColor === "b" ? g.white : `${g.white} vs ${g.black}`;
            const oppElo = g.userColor === "w" ? g.blackElo : g.userColor === "b" ? g.whiteElo : undefined;
            return (
              <Link
                key={g.id}
                href={`/game?id=${encodeURIComponent(g.id)}`}
                className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-surface-2/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {opp} {oppElo ? <span className="tabular font-normal text-muted">{oppElo}</span> : null}
                  </p>
                  <p className="tabular text-[13px] text-muted">
                    {TIME_LABEL[g.timeClass ?? ""] ?? g.timeClass} · {new Date(g.endTime).toLocaleDateString("en-GB")}
                  </p>
                </div>
                <span
                  title={o.label}
                  aria-label={o.label}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] font-mono text-[16px] font-bold ring-1 ring-inset ring-white/10 backdrop-blur-md ${o.tone}`}
                >
                  {o.letter}
                </span>
                <IconChevronRight size={16} className="text-muted" />
              </Link>
            );
          })}
        </Panel>
      )}

      {games && games.length === 0 && !syncing && (
        <Panel className="p-6 text-center">
          <p className="text-muted">No games yet.</p>
        </Panel>
      )}

      {games && games.length > 0 && (
        <div className="mt-4 text-center">
          <Button variant="ghost" onClick={() => sync(24)} disabled={syncing}>
            Load older games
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
      await claimChessCom(n);
      await setSetting("chesscomUser", n);
      await syncChessCom();
    } catch (e) {
      if (await db.settings.get("chesscomUser")) await db.settings.delete("chesscomUser");
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-[85dvh] items-center">
      <div className="mx-auto w-full max-w-md">
        <span className="flex h-16 w-16 items-center justify-center rounded-[18px] bg-coral">
          <Image src="/shark.png" alt="" width={44} height={37} />
        </span>
        <h1 className="mt-6 text-[32px] font-bold leading-tight tracking-tight">Your chess.com name</h1>
        <label className="sr-only" htmlFor="cc-user">
          chess.com username
        </label>
        <input
          id="cc-user"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && save()}
          placeholder="e.g. hikaru"
          autoCapitalize="none"
          autoCorrect="off"
          className="mt-6 h-13 w-full rounded-xl bg-surface px-4 text-[17px] outline-none ring-1 ring-line placeholder:text-muted/60 focus:ring-2 focus:ring-coral"
        />
        {error && <p className="mt-2 text-[14px] text-bad">{error}</p>}
        <Button variant="primary" size="lg" className="mt-4 w-full" onClick={save} disabled={busy || !name.trim()}>
          {busy ? "Loading games..." : "Load games"}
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
      router.push(`/game?id=${encodeURIComponent(id)}`);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const paste = async () => {
    try {
      setPgn(await navigator.clipboard.readText());
    } catch {
      setError("Clipboard access denied. Paste it manually.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end bg-[#010c18]/70 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-labelledby="paste-title"
        className="mx-auto w-full max-w-lg rounded-t-3xl bg-surface p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] md:rounded-3xl md:pb-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="paste-title" className="text-[20px] font-bold">
          Paste a game
        </h2>
        <p className="mt-1 text-[14px] text-muted">On chess.com: share the game, copy the PGN.</p>
        <textarea
          value={pgn}
          onChange={(e) => setPgn(e.target.value)}
          rows={7}
          placeholder="1. d4 d5 2. Bf4 ..."
          className="mt-4 w-full rounded-xl bg-canvas p-3 font-mono text-[13px] outline-none ring-1 ring-line focus:ring-2 focus:ring-coral"
        />
        {error && <p className="mt-1 text-[14px] text-bad">{error}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button onClick={paste}>From clipboard</Button>
          <Button variant="primary" onClick={submit} disabled={!pgn.trim()}>
            Analyse
          </Button>
        </div>
      </div>
    </div>
  );
}
