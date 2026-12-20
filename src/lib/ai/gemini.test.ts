import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ env: () => ({ GOOGLE_API_KEY: "google-test" }) }));

const generateContent = vi.fn(async () => ({ text: '{"urunKodu":null}' }));
const kurucu = vi.fn();
vi.mock("@google/genai", () => ({
  ThinkingLevel: { MINIMAL: "MINIMAL" },
  GoogleGenAI: class {
    models = { generateContent };
    constructor(ayarlar: unknown) {
      kurucu(ayarlar);
    }
  },
}));

const { geminiIstemcisi } = await import("./gemini");

describe("geminiIstemcisi", () => {
  it("SDK tekrarını kapatır, 10 sn süre, düşük token, araç yok, JSON çıktı", async () => {
    const signal = new AbortController().signal;
    const metin = await geminiIstemcisi.jsonUret({
      sistem: "sistem",
      icerik: "<musteri_metni>\npencere\n</musteri_metni>",
      jsonSemasi: { type: "object" },
      maxCiktiToken: 256,
      signal,
    });

    expect(metin).toBe('{"urunKodu":null}');
    expect(kurucu).toHaveBeenCalledWith({
      apiKey: "google-test",
      httpOptions: { timeout: 10_000, retryOptions: { attempts: 1 } },
    });
    expect(generateContent).toHaveBeenCalledWith({
      model: "gemini-3.5-flash-lite",
      contents: "<musteri_metni>\npencere\n</musteri_metni>",
      config: {
        systemInstruction: "sistem",
        responseMimeType: "application/json",
        responseJsonSchema: { type: "object" },
        maxOutputTokens: 256,
        temperature: 0,
        thinkingConfig: { thinkingLevel: "MINIMAL" },
        abortSignal: signal,
      },
    });
    const [[istek]] = generateContent.mock.calls as unknown as [[{ config: object }]];
    expect(istek.config).not.toHaveProperty("tools");
  });
});
