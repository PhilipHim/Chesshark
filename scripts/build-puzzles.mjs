// Builds rating-bucketed puzzle files from the Lichess puzzle database (CC0).
// Usage: zstd -dc lichess_db_puzzle.csv.zst | node scripts/build-puzzles.mjs
import { createInterface } from "node:readline";
import { mkdirSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";

const PER_BUCKET = 300;
const MIN_BUCKET = 400;
const MAX_BUCKET = 2800;
const OUT = new URL("../public/puzzles/", import.meta.url);

const buckets = new Map();
for (let b = MIN_BUCKET; b <= MAX_BUCKET; b += 100) buckets.set(b, []);
let open = buckets.size;

const rl = createInterface({ input: process.stdin });
let header = true;
for await (const line of rl) {
  if (header) {
    header = false;
    continue;
  }
  const [id, fen, moves, rating, rd, popularity, plays, themes] = line.split(",");
  const r = Number(rating);
  if (Number(popularity) < 85 || Number(plays) < 300 || Number(rd) > 85) continue;
  const bucket = Math.min(MAX_BUCKET, Math.max(MIN_BUCKET, Math.floor(r / 100) * 100));
  const list = buckets.get(bucket);
  if (list.length >= PER_BUCKET) continue;

  // Lichess stores the position before the opponent's last move; play it so
  // the puzzle starts with the solver to move.
  const uci = moves.split(" ");
  const chess = new Chess(fen);
  const first = uci.shift();
  chess.move({ from: first.slice(0, 2), to: first.slice(2, 4), promotion: first[4] });
  list.push([id, chess.fen(), uci.join(" "), r, themes, first]);
  if (list.length === PER_BUCKET && --open === 0) break;
}
rl.close();

mkdirSync(OUT, { recursive: true });
const index = [];
for (const [bucket, list] of buckets) {
  writeFileSync(new URL(`${bucket}.json`, OUT), JSON.stringify(list));
  index.push([bucket, list.length]);
}
writeFileSync(new URL("index.json", OUT), JSON.stringify(index));
console.log(index.map(([b, n]) => `${b}:${n}`).join(" "));
process.exit(0);
