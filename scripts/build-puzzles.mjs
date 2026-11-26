// Builds one file per puzzle theme with 20 levels of rising difficulty from
// the Lichess puzzle database (CC0).
// Usage: zstd -dc lichess_db_puzzle.csv.zst | node scripts/build-puzzles.mjs
import { createInterface } from "node:readline";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";

const THEMES = [
  "mateIn1", "mateIn2", "mateIn3", "backRankMate", "smotheredMate",
  "fork", "pin", "skewer", "discoveredAttack", "doubleCheck",
  "hangingPiece", "trappedPiece", "sacrifice", "deflection", "attraction",
  "promotion", "defensiveMove", "endgame", "rookEndgame", "pawnEndgame",
];
const LEVELS = 20;
const PER_LEVEL = 8;
const PER_BUCKET = 14;
const OUT = new URL("../public/puzzles/", import.meta.url);

// theme -> rating bucket -> rows
const pools = new Map(THEMES.map((t) => [t, new Map()]));

const rl = createInterface({ input: process.stdin });
let header = true;
for await (const line of rl) {
  if (header) {
    header = false;
    continue;
  }
  const [id, fen, moves, rating, rd, popularity, plays, themes] = line.split(",");
  if (Number(popularity) < 80 || Number(plays) < 200 || Number(rd) > 90) continue;
  const r = Number(rating);
  const bucket = Math.floor(r / 100);
  const tags = themes.split(" ");
  let row = null;
  for (const theme of THEMES) {
    if (!tags.includes(theme)) continue;
    const buckets = pools.get(theme);
    const list = buckets.get(bucket) ?? [];
    if (list.length >= PER_BUCKET) continue;
    if (!row) {
      // Lichess stores the position before the opponent's last move
      const uci = moves.split(" ");
      const chess = new Chess(fen);
      const first = uci.shift();
      chess.move({ from: first.slice(0, 2), to: first.slice(2, 4), promotion: first[4] });
      row = [id, chess.fen(), uci.join(" "), r, first];
    }
    list.push(row);
    buckets.set(bucket, list);
  }
}
rl.close();

rmSync(OUT, { recursive: true, force: true });
mkdirSync(new URL("themes/", OUT), { recursive: true });
const index = {};
for (const theme of THEMES) {
  const all = [...pools.get(theme).values()].flat().sort((a, b) => a[3] - b[3]);
  const levels = [];
  for (let l = 0; l < LEVELS; l++) {
    const chunk = all.slice(Math.floor((l * all.length) / LEVELS), Math.floor(((l + 1) * all.length) / LEVELS));
    const step = Math.max(1, Math.floor(chunk.length / PER_LEVEL));
    levels.push(chunk.filter((_, i) => i % step === 0).slice(0, PER_LEVEL));
  }
  writeFileSync(new URL(`themes/${theme}.json`, OUT), JSON.stringify(levels));
  index[theme] = levels.map((lv) => [lv[0]?.[3] ?? 0, lv[lv.length - 1]?.[3] ?? 0]);
  console.log(theme, all.length, levels.map((lv) => lv.length).join(","));
}
writeFileSync(new URL("index.json", OUT), JSON.stringify(index));
process.exit(0);
