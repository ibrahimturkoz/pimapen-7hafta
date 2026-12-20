import { z } from "zod";
import { fiyatTalebiSemasi } from "@/lib/pricing";
import { MAX_ADET } from "@/lib/pricing/sinirlar";
import { olcuMetniniOku } from "./birim";
import type { AiKatalogu } from "./katalog";
import { MAX_CEVAP_METNI } from "./sinirlar";

// AI'dan ya da müşteriden gelen, henüz onaylanmamış talep. Fiyat alanı yoktur.
export type Taslak = {
  urunKodu: string | null;
  genislikMm: number | null;
  yukseklikMm: number | null;
  adet: number | null;
  secenekler: Record<string, true | number>;
};

export function bosTaslak(): Taslak {
  return { urunKodu: null, genislikMm: null, yukseklikMm: null, adet: null, secenekler: {} };
}

export const SORU_SIRASI = ["urunKodu", "genislikMm", "yukseklikMm", "adet"] as const;
export type SoruAlani = (typeof SORU_SIRASI)[number];

// Sorular sabittir; müşteriye AI'ın ürettiği metin gösterilmez.
export const SORULAR: Record<SoruAlani, string> = {
  urunKodu: "Hangi ürün için teklif istiyorsunuz?",
  genislikMm: "Genişlik ne kadar? Birimiyle yazın, örneğin 120 cm.",
  yukseklikMm: "Yükseklik ne kadar? Birimiyle yazın, örneğin 150 cm.",
  adet: "Kaç adet istiyorsunuz?",
};

export function eksikAlan(taslak: Taslak): SoruAlani | null {
  return SORU_SIRASI.find((alan) => taslak[alan] === null) ?? null;
}

export type CevapSonucu = { ok: true; taslak: Taslak } | { ok: false; mesaj: string };

function urunuBul(metin: string, katalog: AiKatalogu) {
  const aranan = metin.toLocaleLowerCase("tr");
  return (
    katalog.urunler.find((urun) => urun.kod === metin) ??
    katalog.urunler.find((urun) => urun.ad.toLocaleLowerCase("tr") === aranan)
  );
}

// Tek bir soruya verilen kısa cevabı AI'sız, kodla okur.
export function cevabiIsle(
  taslak: Taslak,
  alan: SoruAlani,
  cevap: string,
  katalog: AiKatalogu,
): CevapSonucu {
  const metin = cevap.trim().slice(0, MAX_CEVAP_METNI);
  if (!metin) return { ok: false, mesaj: "Cevap boş görünüyor. Lütfen yazıp tekrar gönderin." };

  if (alan === "urunKodu") {
    const urun = urunuBul(metin, katalog);
    if (!urun) return { ok: false, mesaj: "Bu ürünü bulamadım. Lütfen listeden birini seçin." };
    const secenekler = urun.kod === taslak.urunKodu ? taslak.secenekler : {};
    return { ok: true, taslak: { ...taslak, urunKodu: urun.kod, secenekler } };
  }

  if (alan === "adet") {
    const eslesme = metin.match(/^(\d{1,4})\s*(adet|tane)?\.?$/iu);
    const adet = eslesme ? Number(eslesme[1]) : NaN;
    if (!Number.isInteger(adet) || adet < 1 || adet > MAX_ADET) {
      return { ok: false, mesaj: `Adet 1 ile ${MAX_ADET} arasında tam sayı olmalı. Örneğin 2.` };
    }
    return { ok: true, taslak: { ...taslak, adet } };
  }

  const olcu = olcuMetniniOku(metin);
  if (!olcu.ok) {
    return {
      ok: false,
      mesaj:
        olcu.neden === "birim_yok"
          ? "Birimi de yazın: örneğin 120 cm ya da 1200 mm."
          : "Ölçüyü okuyamadım. 120 cm, 1,5 m ya da 1200 mm gibi yazın (en fazla 20 m).",
    };
  }
  return { ok: true, taslak: { ...taslak, [alan]: olcu.mm } };
}

// Müşteri onayladığında gönderilen talep. Sunucuda yine bu şemayla doğrulanır.
export const onaylananTalepSemasi = fiyatTalebiSemasi.extend({
  urunKodu: z.string().regex(/^[a-z0-9_]{2,40}$/),
});

export type OnaylananTalep = z.output<typeof onaylananTalepSemasi>;
