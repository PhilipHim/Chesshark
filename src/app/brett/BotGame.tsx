"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "@/components/Board";
import { BoardLayout, Button, IconButton, PageHeader, Panel } from "@/components/ui";
import { IconBulb, IconFlag, IconFlip, IconRefresh, IconUndo } from "@/components/icons";
import { botMove, type BotLevel } from "@/lib/bot";
import { getEngine } from "@/lib/engine";
import { getSetting } from "@/lib/db";
import { importPgn } from "@/lib/games";
import { gameOverOf, materialBalance, MoveList, PlayerRow, type GameOver, type Prefs } from "./shared";

type Ply = { san: string; from: string; to: string; fen: string };

const START = new Chess().fen();

export function BotGame({
  bot,
  userColor,
  prefs,
  onExit,
  onRestart,
}: {
  bot: BotLevel;
  userColor: "w" | "b";
  prefs: Prefs;
  onExit: () => void;
  onRestart: () => void;
}) {
  const router = useRouter();
  const [plies, setPlies] = useState<Ply[]>([]);
  const [resigned, setResigned] = useState(false);
  const [orientation, setOrientation] = useState<"white" | "black">(userColor === "w" ? "white" : "black");
  const [hint, setHint] = useState<{ fen: string; uci: string } | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const generation = useRef(0);

  const fen = plies.length ? plies[plies.length - 1].fen : START;
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn();
  const over: GameOver = resigned
    ? { result: userColor === "w" ? "0-1" : "1-0", reason: "Aufgegeben" }
    : gameOverOf(chess);
  const botTurn = !over && turn !== userColor;

  useEffect(() => {
    if (!botTurn) return;
    const gen = generation.current;
    const started = Date.now();
    botMove(fen, bot)
      .then((uci) => {
        if (!uci) return;
        const wait = Math.max(0, 450 - (Date.now() - started));
        setTimeout(() => {
          if (generation.current !== gen) return;
          const c = new Chess(fen);
          const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
          setPlies((p) => [...p, { san: m.san, from: m.from, to: m.to, fen: c.fen() }]);
        }, wait);
      })
      .catch(() => {});
  }, [botTurn, fen, bot]);

  useEffect(() => () => getEngine().cancelAll(), []);

  const onMove = (from: string, to: string, promotion?: string) => {
    if (botTurn || over) return false;
    const c = new Chess(fen);
    try {
      const m = c.move({ from, to, promotion });
      setPlies((p) => [...p, { san: m.san, from: m.from, to: m.to, fen: c.fen() }]);
      setHint(null);
      return true;
    } catch {
      return false;
    }
  };

  const takeback = () => {
    generation.current++;
    getEngine().cancelAll();
    setHint(null);
    setPlies((p) => {
      // Step back until the user is to move again
      let n = Math.max(0, p.length - 1);
      while (n > 0 && new Chess(p[n - 1].fen).turn() !== userColor) n--;
      return p.slice(0, n);
    });
  };

  const askHint = async () => {
    setHintLoading(true);
    try {
      const r = await getEngine().analyse(fen, { depth: 14, movetime: 900, multiPv: 1 });
      if (r.bestMove) setHint({ fen, uci: r.bestMove });
    } catch {
      // engine busy or cancelled
    } finally {
      setHintLoading(false);
    }
  };

  const analyse = async () => {
    setSaving(true);
    const user = (await getSetting("chesscomUser")) || "Du";
    const pgnGame = new Chess();
    for (const p of plies) pgnGame.move(p.san);
    const botName = `Chesser Bot Stufe ${bot.level}`;
    pgnGame.setHeader("Event", "Chesser gegen Bot");
    pgnGame.setHeader("White", userColor === "w" ? user : botName);
    pgnGame.setHeader("Black", userColor === "b" ? user : botName);
    pgnGame.setHeader("Date", new Date().toISOString().slice(0, 10).replace(/-/g, "."));
    pgnGame.setHeader("Result", over?.result ?? "*");
    const id = await importPgn(pgnGame.pgn());
    router.push(`/partie?id=${encodeURIComponent(id)}`);
  };

  const last = plies[plies.length - 1];
  const material = materialBalance(fen);
  const botColor = userColor === "w" ? "b" : "w";
  const top = orientation === "white" ? "b" : "w";
  const row = (c: "w" | "b") =>
    c === botColor ? (
      <PlayerRow name={bot.name} detail={`Bot, Stufe ${bot.level}`} color={c} material={material} active={!over && turn === c} />
    ) : (
      <PlayerRow name="Du" color={c} material={material} active={!over && turn === c} />
    );

  const userWon = over && ((over.result === "1-0" && userColor === "w") || (over.result === "0-1" && userColor === "b"));
  const draw = over?.result === "1/2-1/2";
  const activeHint = hint && hint.fen === fen ? hint.uci : null;

  return (
    <div>
      <PageHeader title={`Gegen ${bot.name}`} back={{ onClick: onExit, label: "Spielen" }} />
      <BoardLayout
        board={
          <div>
            {row(top)}
            <Board
              id="bot"
              fen={fen}
              orientation={orientation}
              onMove={!botTurn && !over ? onMove : undefined}
              highlight={last ? { from: last.from, to: last.to } : null}
              arrows={
                activeHint
                  ? [{ startSquare: activeHint.slice(0, 2), endSquare: activeHint.slice(2, 4), color: "rgba(255,107,53,0.85)" }]
                  : []
              }
            />
            {row(top === "w" ? "b" : "w")}
          </div>
        }
        panel={
          <div className="space-y-3">
            <Panel className="p-4">
              {over ? (
                <div>
                  <p className="text-[22px] font-bold">{draw ? "Remis" : userWon ? "Gewonnen" : "Verloren"}</p>
                  <p className="text-[15px] text-muted">
                    {over.reason} · {over.result.replace("1/2", "½")}
                  </p>
                  <div className="mt-4 grid gap-2">
                    <Button variant="primary" size="lg" onClick={analyse} disabled={saving || plies.length < 2}>
                      {saving ? "Wird gespeichert..." : "Partie analysieren"}
                    </Button>
                    <Button onClick={onRestart}>
                      <IconRefresh size={18} /> Neue Partie
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[17px] font-semibold">{botTurn ? `${bot.name} denkt nach...` : "Du bist am Zug"}</p>
                  {chess.inCheck() && <span className="text-[14px] font-semibold text-bad">Schach</span>}
                </div>
              )}
            </Panel>

            {!over && (
              <div className="flex gap-2">
                {prefs.allowHints && (
                  <Button className="flex-1" onClick={askHint} disabled={botTurn || hintLoading}>
                    <IconBulb size={18} /> Tipp
                  </Button>
                )}
                {prefs.allowTakeback && (
                  <IconButton label="Zug zurücknehmen" onClick={takeback} disabled={plies.length === 0}>
                    <IconUndo />
                  </IconButton>
                )}
                <IconButton label="Brett drehen" onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}>
                  <IconFlip />
                </IconButton>
                <IconButton
                  label="Aufgeben"
                  onClick={() => {
                    if (window.confirm("Partie aufgeben?")) {
                      generation.current++;
                      getEngine().cancelAll();
                      setResigned(true);
                    }
                  }}
                >
                  <IconFlag />
                </IconButton>
              </div>
            )}

            <Panel className="max-h-72 overflow-y-auto p-4 lg:max-h-[50vh]">
              <MoveList sans={plies.map((p) => p.san)} />
            </Panel>
          </div>
        }
      />
    </div>
  );
}
