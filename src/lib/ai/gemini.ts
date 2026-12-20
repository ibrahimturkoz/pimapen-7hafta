import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { env } from "@/lib/env";
import type { AiIstemcisi } from "./istemci";
import { AI_MODELI, ZAMAN_ASIMI_MS } from "./sinirlar";

let ai: GoogleGenAI | undefined;

function istemci(): GoogleGenAI {
  // SDK varsayılanı 5 denemedir; tekrar yalnız alanlariCikar içinde, toplam süreye bağlı yapılır.
  ai ??= new GoogleGenAI({
    apiKey: env().GOOGLE_API_KEY,
    httpOptions: { timeout: ZAMAN_ASIMI_MS, retryOptions: { attempts: 1 } },
  });
  return ai;
}

export const geminiIstemcisi: AiIstemcisi = {
  async jsonUret({ sistem, icerik, jsonSemasi, maxCiktiToken, signal }) {
    const yanit = await istemci().models.generateContent({
      model: AI_MODELI,
      contents: icerik,
      config: {
        systemInstruction: sistem,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSemasi,
        maxOutputTokens: maxCiktiToken,
        temperature: 0,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        abortSignal: signal,
      },
    });
    return yanit.text ?? "";
  },
};
