import { z } from "zod";
import { MAX_TALEP_METNI } from "@/lib/ai/sinirlar";
import { onaylananTalepSemasi } from "@/lib/ai/sohbet";
import type { DokumSatiri } from "@/lib/pricing";

export const atolyeSlugSemasi = z
  .string()
  .min(3)
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const bosIseYok = (deger: unknown) =>
  typeof deger === "string" && deger.trim() === "" ? undefined : deger;

// Yalnız atölyenin geri dönüşü için gereken iletişim bilgisi (KVKK: fazla veri yok).
// Ad, atölye adına giden e-postaya yazılır: bağlantı, adres ya da rakam taşıyamaz.
export const musteriSemasi = z.object({
  ad: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^\p{L}(?:[\p{L}\p{M} '’-]|\.(?=\s|$))*$/u),
  telefon: z
    .string()
    .trim()
    .max(20)
    .regex(/^\+?[0-9\s()-]+$/)
    .refine((t) => t.replace(/\D/g, "").length >= 10),
  eposta: z.preprocess(bosIseYok, z.email().max(254).optional()),
});

export type Musteri = z.output<typeof musteriSemasi>;

export const okuIstegiSemasi = z.object({
  atolye: atolyeSlugSemasi,
  metin: z.string().max(MAX_TALEP_METNI),
});

export const teklifIstegiSemasi = z.object({
  atolye: atolyeSlugSemasi,
  musteri: musteriSemasi,
  talepMetni: z.preprocess(bosIseYok, z.string().trim().max(MAX_TALEP_METNI).optional()),
  talep: onaylananTalepSemasi,
});

export type TeklifIstegi = z.input<typeof teklifIstegiSemasi>;

export type TeklifOzeti = {
  takipKodu: string;
  urunAdi: string;
  genislikMm: number;
  yukseklikMm: number;
  adet: number;
  satirlar: DokumSatiri[];
  toplamKurus: number;
};
