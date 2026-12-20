import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  SIPARIS_DURUMLARI,
  SIPARIS_GECISLERI,
  siparisGecisiGecerliMi,
  sonDurumMu,
  TEKLIF_DURUMLARI,
} from "./durumlar";

const migrationDir = join(process.cwd(), "supabase", "migrations");
const sql = readdirSync(migrationDir)
  .filter((dosya) => dosya.endsWith(".sql"))
  .sort()
  .map((dosya) => readFileSync(join(migrationDir, dosya), "utf8"))
  .join("\n");

function enumDegerleri(ad: string): string[] {
  const eslesme = sql.match(new RegExp(`create type public\\.${ad} as enum \\(([^)]*)\\)`, "i"));
  const govde = eslesme?.[1];
  if (!govde) throw new Error(`${ad} enum'u migration'da bulunamadı`);
  return [...govde.matchAll(/'([^']+)'/g)].map((m) => m[1] ?? "");
}

describe("durum listeleri", () => {
  it("teklif durumları veritabanı enum'u ile aynı", () => {
    expect(enumDegerleri("teklif_durumu")).toEqual([...TEKLIF_DURUMLARI]);
  });

  it("sipariş durumları veritabanı enum'u ile aynı", () => {
    expect(enumDegerleri("siparis_durumu")).toEqual([...SIPARIS_DURUMLARI]);
  });
});

describe("sipariş durum geçişleri", () => {
  it("akış ileri gider; teslim ve iptal son durumdur", () => {
    expect(siparisGecisiGecerliMi("alindi", "uretimde")).toBe(true);
    expect(siparisGecisiGecerliMi("uretimde", "hazir")).toBe(true);
    expect(siparisGecisiGecerliMi("hazir", "teslim_edildi")).toBe(true);
    expect(sonDurumMu("teslim_edildi")).toBe(true);
    expect(sonDurumMu("iptal")).toBe(true);
    expect(SIPARIS_DURUMLARI.filter(sonDurumMu)).toEqual(["teslim_edildi", "iptal"]);
  });

  it("geri dönüş, atlama ve aynı duruma geçiş yok", () => {
    expect(siparisGecisiGecerliMi("uretimde", "alindi")).toBe(false);
    expect(siparisGecisiGecerliMi("alindi", "hazir")).toBe(false);
    expect(siparisGecisiGecerliMi("alindi", "teslim_edildi")).toBe(false);
    expect(siparisGecisiGecerliMi("teslim_edildi", "iptal")).toBe(false);
    expect(siparisGecisiGecerliMi("iptal", "alindi")).toBe(false);
    for (const d of SIPARIS_DURUMLARI) expect(siparisGecisiGecerliMi(d, d)).toBe(false);
  });

  it("kapanmamış her sipariş iptal edilebilir", () => {
    for (const d of SIPARIS_DURUMLARI.filter((d) => !sonDurumMu(d))) {
      expect(SIPARIS_GECISLERI[d]).toContain("iptal");
    }
  });
});
