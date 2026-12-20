import { z } from "zod";
import { MAX_ADET, MAX_SECENEK_MIKTARI, MAX_SECENEK_SAYISI } from "@/lib/pricing/sinirlar";
import { mmyeCevir, OLCU_BIRIMLERI } from "./birim";
import type { AiKatalogu } from "./katalog";
import type { Taslak } from "./sohbet";

const olcuSemasi = z
  .object({ deger: z.number().positive().max(100_000), birim: z.enum(OLCU_BIRIMLERI) })
  .nullish();

// AI çıktısı. Tanımsız alanlar (ör. fiyat, toplamKurus) zod tarafından atılır.
export const aiCiktisiSemasi = z.object({
  urunKodu: z.string().max(40).nullish(),
  genislik: olcuSemasi,
  yukseklik: olcuSemasi,
  adet: z.int().min(1).max(MAX_ADET).nullish(),
  secenekler: z
    .array(z.object({ kod: z.string().max(40), miktar: z.int().min(1).max(MAX_SECENEK_MIKTARI) }))
    .max(MAX_SECENEK_SAYISI)
    .nullish(),
});

export type AiCiktisi = z.infer<typeof aiCiktisiSemasi>;

// Gemini'ye verilen yanıt şeması. Ürün ve seçenek kodları katalogla sınırlanır.
export function ciktiJsonSemasi(katalog: AiKatalogu) {
  const secenekKodlari = [
    ...new Set(katalog.urunler.flatMap((urun) => urun.secenekler.map((s) => s.kod))),
  ];
  const olcu = {
    anyOf: [
      {
        type: "object",
        properties: {
          deger: { type: "number", minimum: 0 },
          birim: { type: "string", enum: [...OLCU_BIRIMLERI] },
        },
        required: ["deger", "birim"],
      },
      { type: "null" },
    ],
  };
  return {
    type: "object",
    properties: {
      urunKodu: {
        anyOf: [{ type: "string", enum: katalog.urunler.map((u) => u.kod) }, { type: "null" }],
      },
      genislik: olcu,
      yukseklik: olcu,
      adet: { anyOf: [{ type: "integer", minimum: 1, maximum: MAX_ADET }, { type: "null" }] },
      secenekler: {
        type: "array",
        maxItems: MAX_SECENEK_SAYISI,
        items: {
          type: "object",
          properties: {
            kod: secenekKodlari.length
              ? { type: "string", enum: secenekKodlari }
              : { type: "string" },
            miktar: { type: "integer", minimum: 1, maximum: MAX_SECENEK_MIKTARI },
          },
          required: ["kod", "miktar"],
        },
      },
    },
    required: ["urunKodu", "genislik", "yukseklik", "adet", "secenekler"],
  };
}

// Katalogda olmayan ürün/seçenek ve sınır dışı ölçü atılır; eksik alan sonra sorulur.
export function ciktiyiTaslagaCevir(cikti: AiCiktisi, katalog: AiKatalogu): Taslak {
  const urun = katalog.urunler.find((u) => u.kod === cikti.urunKodu);
  const secenekler: Taslak["secenekler"] = {};
  if (urun) {
    for (const { kod, miktar } of cikti.secenekler ?? []) {
      const secenek = urun.secenekler.find((s) => s.kod === kod);
      if (!secenek || kod in secenekler) continue;
      secenekler[kod] = secenek.miktarli && miktar > 1 ? miktar : true;
    }
  }
  return {
    urunKodu: urun?.kod ?? null,
    genislikMm: cikti.genislik ? mmyeCevir(cikti.genislik.deger, cikti.genislik.birim) : null,
    yukseklikMm: cikti.yukseklik ? mmyeCevir(cikti.yukseklik.deger, cikti.yukseklik.birim) : null,
    adet: cikti.adet ?? null,
    secenekler,
  };
}
