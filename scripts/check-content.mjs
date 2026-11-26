// Validates opening lines and lesson exercises: legal moves, and Stockfish
// agrees that exercise solutions are clearly the best move.
// Usage: node scripts/check-content.mjs
import { Chess } from "chess.js";
import { createRequire } from "node:module";
import { london } from "../src/content/openings/london.ts";
import { caroKann } from "../src/content/openings/carokann.ts";
import { italian, queensGambit, sicilian, scandinavian } from "../src/content/openings/standard.ts";
import { lessons } from "../src/content/lessons.ts";

const require = createRequire(import.meta.url);
let problems = 0;
const fail = (msg) => {
  problems++;
  console.log("  ✗ " + msg);
};

function engine() {
  let resolve;
  let lines = [];
  const sf = require("stockfish")("lite-single", (line) => {
    if (line.startsWith("info") && line.includes(" pv ")) {
      const k = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
      const cp = / score cp (-?\d+)/.exec(line);
      const mate = / score mate (-?\d+)/.exec(line);
      lines[k] = { cp: cp ? Number(cp[1]) : null, mate: mate ? Number(mate[1]) : null, move: line.split(" pv ")[1].split(" ")[0] };
    }
    if (line.startsWith("bestmove")) resolve(lines.filter(Boolean));
  });
  sf.processCommand("uci");
  return {
    analyse(fen, multipv = 2, depth = 18) {
      lines = [];
      return new Promise((r) => {
        resolve = r;
        sf.processCommand(`setoption name MultiPV value ${multipv}`);
        sf.processCommand(`position fen ${fen}`);
        sf.processCommand(`go depth ${depth}`);
      });
    },
    quit: () => sf.terminate?.(),
  };
}

const score = (l) => (l.mate !== null ? (l.mate > 0 ? 100000 - l.mate : -100000 - l.mate) : l.cp);

const sf = engine();

for (const course of [london, caroKann, italian, queensGambit, sicilian, scandinavian]) {
  console.log(`Kurs ${course.name}`);
  for (const line of course.lines) {
    const chess = new Chess();
    for (const [i, step] of line.steps.entries()) {
      const fenBefore = chess.fen();
      try {
        chess.move(step.san);
      } catch {
        fail(`${line.id}: Zug ${i + 1} ${step.san} ist illegal`);
        break;
      }
      // For trained lines, the learner's own moves should not be engine blunders
      const learnerMove = (chess.turn() === "w" ? "b" : "w") === course.side;
      if (line.kind !== "trap" && learnerMove) {
        const [best] = await sf.analyse(fenBefore, 1, 14);
        const [after] = await sf.analyse(chess.fen(), 1, 14);
        const loss = score(best) + score(after);
        if (loss > 120) fail(`${line.id}: ${step.san} verliert laut Engine ${loss} cp (bester Zug ${best.move})`);
      }
    }
  }
}

for (const lesson of lessons) {
  console.log(`Lektion ${lesson.title}`);
  for (const [i, ex] of lesson.exercises.entries()) {
    const chess = new Chess(ex.fen);
    for (const u of ex.solution) {
      try {
        chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      } catch {
        fail(`${lesson.slug}#${i}: Lösungszug ${u} illegal`);
      }
    }
    const [best, second] = await sf.analyse(ex.fen, 2, 20);
    // Any mate in one is accepted by the app, so uniqueness does not matter there
    if (best.mate === 1 && chess.isCheckmate()) continue;
    if (best.move !== ex.solution[0]) fail(`${lesson.slug}#${i}: Engine bevorzugt ${best.move} statt ${ex.solution[0]}`);
    else if (second && score(best) - score(second) < 200 && !(best.mate > 0 && !(second.mate > 0)))
      fail(`${lesson.slug}#${i}: nicht eindeutig, ${second.move} ist fast gleich gut`);
  }
}

console.log(problems ? `\n${problems} Problem(e)` : "\nAlles in Ordnung");
sf.quit();
process.exit(problems ? 1 : 0);
