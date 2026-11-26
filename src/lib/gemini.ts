import "server-only";
import { GoogleGenAI } from "@google/genai";

const FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite"];

let client: GoogleGenAI | null = null;
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing");
  client ??= new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  return client;
}

export const SYSTEM_PROMPT = `You are a patient, honest chess coach for a club and hobby player (roughly 600 to 1400 Elo).
You explain in English, relaxed and clear, in short sentences without jargon. When you use a term like fork, pin, skewer, discovered attack or tempo for the first time, explain it briefly.
You receive engine data from Stockfish. This data is the truth: never invent moves or lines that are not in the data. When you explain an idea, refer to concrete squares and pieces.
Moves are given in standard algebraic notation (Nf3, Bxe5) and you may quote them.
Evaluations are in pawns from White's point of view (+1.0 means White is a pawn better).
Do not use dashes as punctuation and do not use emojis. Separate thoughts with periods, commas or colons.`;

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
      if (!text) throw new Error("Empty response");
      return JSON.parse(text) as T;
    } catch (e) {
      lastError = e;
      const msg = String((e as Error)?.message ?? e);
      // Try the next model only for overload / quota / unknown-model errors
      if (!/429|500|503|404|overloaded|high demand|UNAVAILABLE|RESOURCE_EXHAUSTED|not found/i.test(msg)) break;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Gemini unreachable");
}
