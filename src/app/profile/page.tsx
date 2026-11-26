"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getSetting, setSetting } from "@/lib/db";
import { syncChessCom } from "@/lib/games";
import { DEPTHS, type DepthKey } from "@/lib/analyze";
import { Button, PageHeader, Panel, Section } from "@/components/ui";
import { IconCheck } from "@/components/icons";
import { claimChessCom, signOut } from "@/lib/account";
import { markCleared } from "@/lib/pending";
import { useLocalUser } from "@/lib/session";

const DEPTH_LABEL: Record<DepthKey, { name: string; detail: string }> = {
  schnell: { name: "Fast", detail: "Depth 12. Good for a first look." },
  normal: { name: "Normal", detail: "Depth 16. The best balance." },
  gruendlich: { name: "Deep", detail: "Depth 20. More precise, takes much longer." },
};

export default function SettingsPage() {
  const [name, setName] = useState("");
  const [depth, setDepth] = useState<DepthKey>("normal");
  const [msg, setMsg] = useState<string | null>(null);
  const account = useLocalUser();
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
    setMsg("Loading games...");
    try {
      await claimChessCom(n);
      const prev = await getSetting("chesscomUser");
      if (prev?.toLowerCase() !== n.toLowerCase()) await setSetting("fetchedArchives", "[]");
      await setSetting("chesscomUser", n);
      const added = await syncChessCom();
      setMsg(`Saved. ${added} new games loaded.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  const stats = [
    { label: "Games", value: games },
    { label: "Analysed", value: analyses },
    { label: "Puzzles solved", value: solved },
    { label: "Levels passed", value: levels },
  ];

  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" />

      <Section title="Account">
        <Panel className="flex items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{account?.name}</p>
            <p className="truncate text-[14px] text-muted">{account?.email}</p>
          </div>
          <Button size="sm" onClick={() => void signOut()}>
            Switch profile
          </Button>
        </Panel>
      </Section>

      <Section title="chess.com">
        <Panel className="p-4">
          <label htmlFor="user" className="sr-only">
            Username
          </label>
          <div className="flex gap-2">
            <input
              id="user"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && saveUser()}
              autoCapitalize="none"
              autoCorrect="off"
              className="h-11 min-w-0 flex-1 rounded-xl bg-canvas px-3.5 outline-none ring-1 ring-line focus:ring-2 focus:ring-seal"
            />
            <Button variant="primary" onClick={saveUser}>
              Save
            </Button>
          </div>
          {msg && <p className="mt-2 text-[14px] text-muted">{msg}</p>}
        </Panel>
      </Section>

      <Section title="Stats">
        <Panel className="grid grid-cols-2 divide-line sm:grid-cols-4 sm:divide-x">
          {stats.map((s) => (
            <div key={s.label} className="px-4 py-3.5">
              <p className="tabular font-mono text-[24px] font-semibold">{s.value ?? "0"}</p>
              <p className="text-[13px] text-muted">{s.label}</p>
            </div>
          ))}
        </Panel>
      </Section>

      <Section title="Analysis depth">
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
              </div>
              {depth === k && <IconCheck size={20} />}
            </button>
          ))}
        </Panel>
      </Section>


      <Button
        variant="ghost"
        className="text-bad"
        onClick={async () => {
          if (!confirm("Delete all analyses and explanations? Games and puzzle progress stay.")) return;
          await db.analyses.clear();
          await db.explanations.clear();
          markCleared(["analyses", "explanations"]);
          setMsg("Analyses deleted.");
        }}
      >
        Reset analyses
      </Button>
    </div>
  );
}
