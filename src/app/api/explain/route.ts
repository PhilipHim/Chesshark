import { generateJson } from "@/lib/gemini";

type Moment = {
  ply: number;
  moveLabel: string;
  color: "Weiß" | "Schwarz";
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
  userColor: "Weiß" | "Schwarz" | null;
  opening?: string;
  result: string;
  accuracy: { white: number; black: number };
  moves: string;
  moments: Moment[];
};

type MoveRequest = { kind: "move"; userColor: "Weiß" | "Schwarz" | null; moves: string; moment: Moment };

type PuzzleRequest = { kind: "puzzle"; fen: string; toMove: "Weiß" | "Schwarz"; solution: string[]; themes: string; lang?: "de" | "en" };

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
  `- Halbzug ${m.ply} (${m.moveLabel}, ${m.color}): gespielt ${m.san} → Einstufung "${m.cls}". ` +
  `Bewertung vorher ${m.evalBefore}, danach ${m.evalAfter}. ` +
  `Bester Zug laut Engine: ${m.bestSan ?? "-"} (Variante: ${m.bestLine.join(" ") || "-"}). ` +
  `Engine-Fortsetzung nach dem gespielten Zug: ${m.replyLine.join(" ") || "-"}. FEN vor dem Zug: ${m.fenBefore}`;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (rateLimited(ip)) return Response.json({ error: "Zu viele Anfragen, kurz warten." }, { status: 429 });

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return Response.json({ error: "Ungültige Anfrage" }, { status: 400 });
  }

  try {
    if (body.kind === "game") {
      const prompt = `Partie: ${body.white} (Weiß) gegen ${body.black} (Schwarz), Ergebnis ${body.result}.
${body.opening ? `Eröffnung: ${body.opening}.` : ""}
Der Spieler, dem du hilfst, spielt ${body.userColor ?? "beide Seiten (unbekannt)"}.
Genauigkeit: Weiß ${body.accuracy.white.toFixed(0)}%, Schwarz ${body.accuracy.black.toFixed(0)}%.
Alle Züge: ${body.moves}

Wichtige Momente laut Stockfish:
${body.moments.map(momentLine).join("\n")}

Aufgabe:
1. "summary": 3 bis 5 Sätze, wie die Partie verlaufen ist und wo sie entschieden wurde.
2. "lessons": genau 3 konkrete Lernpunkte für den Spieler, jeweils ein Satz, praktisch formuliert ("Bevor du ... ziehst, prüfe ...").
3. "moves": zu JEDEM wichtigen Moment ein Eintrag mit "ply", "text" (2 bis 4 Sätze: was der Zug macht und warum er gut oder schlecht ist; bei Fehlern was der bessere Zug erreicht hätte; bei brillanten Zügen warum das Opfer funktioniert) und "tip" (ein Satz, worauf man beim nächsten Mal achten sollte).`;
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
      const prompt = `Der Spieler (${body.userColor ?? "unbekannte Farbe"}) möchte einen Zug genau verstehen.
Bisherige Züge: ${body.moves}
${momentLine(body.moment)}

Erkläre ausführlich, aber verständlich:
"text": 3 bis 6 Sätze. Was ist die Idee des gespielten Zuges? Was droht in der Stellung? Warum ist er (nicht) der beste? Was ist der Plan hinter dem Engine-Zug?
"tip": ein Satz als Faustregel für ähnliche Stellungen.`;
      const data = await generateJson(prompt, {
        type: "object",
        properties: { text: { type: "string" }, tip: { type: "string" } },
        required: ["text", "tip"],
      });
      return Response.json(data);
    }

    if (body.kind === "puzzle") {
      const prompt = `Schachpuzzle. FEN: ${body.fen}. ${body.toMove} ist am Zug.
Lösung (abwechselnd ${body.toMove} und Gegner): ${body.solution.join(" ")}.
Themen laut Datenbank: ${body.themes}.
"text": Erkläre in 2 bis 4 Sätzen, warum die Lösung funktioniert und welches Motiv dahinter steckt.
"tip": ein Satz, woran man so ein Motiv in Zukunft erkennt.
${body.lang === "en" ? "WICHTIG: Antworte ausnahmsweise auf Englisch, in einfachem, klarem Englisch." : ""}`;
      const data = await generateJson(prompt, {
        type: "object",
        properties: { text: { type: "string" }, tip: { type: "string" } },
        required: ["text", "tip"],
      }, { thinking: 512 });
      return Response.json(data);
    }

    return Response.json({ error: "Unbekannte Anfrage" }, { status: 400 });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e);
    console.error("explain failed:", msg.slice(0, 500));
    const overloaded = /429|503|high demand|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg);
    return Response.json(
      { error: overloaded ? "Gemini ist gerade ausgelastet. Versuch es gleich nochmal." : "Erklärung fehlgeschlagen." },
      { status: overloaded ? 503 : 500 },
    );
  }
}
