import { generateJson } from "@/lib/gemini";

type Moment = {
  ply: number;
  moveLabel: string;
  color: "White" | "Black";
  san: string;
  cls: string;
  evalBefore: string;
  evalAfter: string;
  bestSan: string | null;
  bestLine: string[];
  replyLine: string[];
  fenBefore: string;
};

type GameRequest = {
  kind: "game";
  white: string;
  black: string;
  userColor: "White" | "Black" | null;
  opening?: string;
  result: string;
  accuracy: { white: number; black: number };
  moves: string;
  moments: Moment[];
};

type MoveRequest = { kind: "move"; userColor: "White" | "Black" | null; moves: string; moment: Moment };

type PuzzleRequest = { kind: "puzzle"; fen: string; toMove: "White" | "Black"; solution: string[]; themes: string };

type Body = GameRequest | MoveRequest | PuzzleRequest;

const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

const momentLine = (m: Moment) =>
  `- Ply ${m.ply} (${m.moveLabel}, ${m.color}): played ${m.san}, classified "${m.cls}". ` +
  `Eval before ${m.evalBefore}, after ${m.evalAfter}. ` +
  `Engine best move: ${m.bestSan ?? "-"} (line: ${m.bestLine.join(" ") || "-"}). ` +
  `Engine continuation after the played move: ${m.replyLine.join(" ") || "-"}. FEN before the move: ${m.fenBefore}`;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (rateLimited(ip)) return Response.json({ error: "Too many requests, wait a moment." }, { status: 429 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    if (body.kind === "game") {
      const prompt = `Game: ${body.white} (White) vs ${body.black} (Black), result ${body.result}.
${body.opening ? `Opening: ${body.opening}.` : ""}
The player you are helping plays ${body.userColor ?? "both sides (unknown)"}.
Accuracy: White ${body.accuracy.white.toFixed(0)}%, Black ${body.accuracy.black.toFixed(0)}%.
All moves: ${body.moves}

Key moments according to Stockfish:
${body.moments.map(momentLine).join("\n")}

Task:
1. "summary": 3 to 5 sentences on how the game went and where it was decided.
2. "lessons": exactly 3 concrete takeaways for the player, one sentence each, practical ("Before you play ..., check ...").
3. "moves": one entry for EVERY key moment with "ply", "text" (2 to 4 sentences: what the move does and why it is good or bad; for mistakes, what the better move would have achieved; for brilliant moves, why the sacrifice works) and "tip" (one sentence on what to watch for next time).`;
      const data = await generateJson(prompt, {
        type: "object",
        properties: {
          summary: { type: "string" },
          lessons: { type: "array", items: { type: "string" } },
          moves: {
            type: "array",
            items: {
              type: "object",
              properties: { ply: { type: "integer" }, text: { type: "string" }, tip: { type: "string" } },
              required: ["ply", "text", "tip"],
            },
          },
        },
        required: ["summary", "lessons", "moves"],
      }, { thinking: 2048 });
      return Response.json(data);
    }

    if (body.kind === "move") {
      const prompt = `The player (${body.userColor ?? "unknown color"}) wants to understand one move in depth.
Moves so far: ${body.moves}
${momentLine(body.moment)}

Explain thoroughly but simply:
"text": 3 to 6 sentences. What is the idea of the played move? What is threatened in the position? Why is it (not) the best? What is the plan behind the engine move?
"tip": one sentence as a rule of thumb for similar positions.`;
      const data = await generateJson(prompt, {
        type: "object",
        properties: { text: { type: "string" }, tip: { type: "string" } },
        required: ["text", "tip"],
      });
      return Response.json(data);
    }

    if (body.kind === "puzzle") {
      const prompt = `Chess puzzle. FEN: ${body.fen}. ${body.toMove} to move.
Solution (alternating ${body.toMove} and the opponent): ${body.solution.join(" ")}.
Themes from the database: ${body.themes}.
"text": explain in 2 to 4 sentences why the solution works and which motif is behind it.
"tip": one sentence on how to spot this motif in the future.`;
      const data = await generateJson(prompt, {
        type: "object",
        properties: { text: { type: "string" }, tip: { type: "string" } },
        required: ["text", "tip"],
      }, { thinking: 512 });
      return Response.json(data);
    }

    return Response.json({ error: "Unknown request" }, { status: 400 });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    console.error("explain failed:", msg.slice(0, 500));
    const overloaded = /429|503|high demand|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg);
    return Response.json(
      { error: overloaded ? "Gemini is busy right now. Try again in a moment." : "Explanation failed." },
      { status: overloaded ? 503 : 500 },
    );
  }
}
