import { describe, expect, it } from "vitest";
import { guvenliDonusYolu } from "./ayar";

describe("guvenliDonusYolu", () => {
  it("panel içindeki yolları kabul eder", () => {
    for (const yol of [
      "/panel",
      "/panel/",
      "/panel/siparisler",
      "/panel/siparisler/00000000-0000-4000-8000-000000000001",
      "/panel?durum=gonderildi&sayfa=2",
    ]) {
      expect(guvenliDonusYolu(yol)).toBe(yol);
    }
  });

  it("başka siteye ya da panel dışına yönlendirmez", () => {
    for (const yol of [
      "https://kotu.example/panel",
      "//kotu.example/panel",
      "/\\kotu.example",
      "/panelx",
      "/panel/../api/teklif",
      "/panel/%2e%2e/giris",
      "/panel@kotu.example",
      "/panel#x",
      "/giris",
      "/",
      "",
      "javascript:alert(1)",
      `/panel/${"a".repeat(300)}`,
    ]) {
      expect(guvenliDonusYolu(yol)).toBe("/panel");
    }
  });

  it("metin olmayan değerde panele döner", () => {
    for (const deger of [null, undefined, 42, ["/panel/siparisler"], {}]) {
      expect(guvenliDonusYolu(deger)).toBe("/panel");
    }
  });
});
