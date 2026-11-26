import "server-only";
import { GoogleGenAI } from "@google/genai";

const FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite"];

let client: GoogleGenAI | null = null;
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY fehlt");
  client ??= new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  return client;
}

export const SYSTEM_PROMPT = `Du bist ein geduldiger, ehrlicher Schachtrainer für einen Vereins- und Hobbyspieler (ungefähr 600 bis 1400 Elo).
Du erklärst auf Deutsch, locker und klar, in kurzen Sätzen ohne Fachchinesisch. Fachbegriffe (Gabel, Fesselung, Spieß, Abzug, Tempo) erklärst du beim ersten Mal kurz.
Du bekommst Engine-Daten von Stockfish. Diese Daten sind die Wahrheit: Erfinde keine Züge und keine Varianten, die nicht in den Daten stehen. Wenn du eine Idee erklärst, beziehe dich auf konkrete Felder und Figuren.
Nenne Figuren deutsch (König, Dame, Turm, Läufer, Springer, Bauer). Züge darfst du in der gelieferten Notation (englische SAN wie Nf3, Bxe5) zitieren.
Bewertungen sind in Bauerneinheiten aus Sicht von Weiß angegeben (+1.0 = Weiß steht einen Bauern besser).
Verwende keine Gedankenstriche und keine Emojis. Trenne Gedanken mit Punkt, Komma oder Doppelpunkt.`;

export async function generateJson<T>(prompt: string, schema: unknown, opts: { thinking?: number } = {}): Promise<T> {
  const ai = getClient();
  const models = [process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(
    (m, i, arr): m is string => !!m && arr.indexOf(m) === i,
  );
  let lastError: unknown;
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseJsonSchema: schema,
          temperature: 0.4,
          ...(model.startsWith("gemini-2.5") ? { thinkingConfig: { thinkingBudget: opts.thinking ?? 1024 } } : {}),
        },
      });
      const text = res.text;
      if (!text) throw new Error("Leere Antwort");
      return JSON.parse(text) as T;
    } catch (e) {
      lastError = e;
      const msg = String((e as Error)?.message ?? e);
      // Try the next model only for overload / quota / unknown-model errors
      if (!/429|500|503|404|overloaded|high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|not found/i.test(msg)) break;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Gemini nicht erreichbar");
}
