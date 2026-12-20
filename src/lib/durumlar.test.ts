import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SIPARIS_DURUMLARI, TEKLIF_DURUMLARI } from "./durumlar";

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
