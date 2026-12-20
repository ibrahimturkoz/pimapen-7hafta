import "server-only";
import { createHmac } from "node:crypto";
import { yoneticiIstemcisi } from "@/lib/db/yonetici";
import { env } from "@/lib/env";
import { HIZ_SINIRLARI, type HizSiniriTuru } from "./sinirlar";

export type GovdeSonucu =
  { ok: true; veri: unknown } | { ok: false; neden: "tur" | "boyut" | "json" };

// Content-Length eksik ya da yanlış olabilir; akış okunurken de sınır uygulanır.
export async function jsonGovdesiOku(istek: Request, maxBayt: number): Promise<GovdeSonucu> {
  const tur = istek.headers.get("content-type") ?? "";
  if (!tur.toLowerCase().startsWith("application/json")) return { ok: false, neden: "tur" };

  const beyan = Number(istek.headers.get("content-length") ?? "0");
  if (beyan > maxBayt) return { ok: false, neden: "boyut" };
  if (!istek.body) return { ok: false, neden: "json" };

  const okuyucu = istek.body.getReader();
  const parcalar: Uint8Array[] = [];
  let toplam = 0;
  for (;;) {
    const { done, value } = await okuyucu.read();
    if (done) break;
    toplam += value.byteLength;
    if (toplam > maxBayt) {
      await okuyucu.cancel();
      return { ok: false, neden: "boyut" };
    }
    parcalar.push(value);
  }

  const bayt = new Uint8Array(toplam);
  let konum = 0;
  for (const parca of parcalar) {
    bayt.set(parca, konum);
    konum += parca.byteLength;
  }
  try {
    return { ok: true, veri: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bayt)) };
  } catch {
    return { ok: false, neden: "json" };
  }
}

// Başka sitelerden tarayıcı üzerinden gönderimi engeller. Origin yoksa (tarayıcı dışı) hız sınırı korur.
export function ayniKaynakMi(istek: Request): boolean {
  const kaynak = istek.headers.get("origin");
  if (!kaynak) return true;
  try {
    return new URL(kaynak).host === new URL(istek.url).host;
  } catch {
    return false;
  }
}

export function istemciIpsi(istek: Request | Headers): string {
  const basliklar = istek instanceof Headers ? istek : istek.headers;
  const ilet = basliklar.get("x-forwarded-for")?.split(",")[0]?.trim();
  const aday = ilet || basliklar.get("x-real-ip")?.trim() || "";
  return /^[0-9a-fA-F:.]{2,45}$/.test(aday) ? aday : "bilinmiyor";
}

// IP kaydedilmez; yalnız sunucu sırrıyla üretilmiş özeti tutulur.
export function hizAnahtari(tur: HizSiniriTuru, ip: string, sir: string): string {
  const ozet = createHmac("sha256", sir).update(`hiz:${tur}:${ip}`).digest("base64url");
  return `${tur}:${ozet.slice(0, 32)}`;
}

// Veritabanına ulaşılamazsa isteği geçirmeyiz (kapalı başarısızlık).
export async function hizSiniriniTuket(
  istek: Request | Headers,
  tur: HizSiniriTuru,
): Promise<boolean> {
  const { limit, pencereSn } = HIZ_SINIRLARI[tur];
  const { data, error } = await yoneticiIstemcisi().rpc("hiz_siniri_tuket", {
    p_anahtar: hizAnahtari(tur, istemciIpsi(istek), env().SUPABASE_SECRET_KEY),
    p_limit: limit,
    p_pencere_sn: pencereSn,
  });
  if (error) {
    console.error("hiz_siniri_tuket", error.code);
    return false;
  }
  return data === true;
}

export function jsonYanit(govde: unknown, durum = 200, ekBasliklar?: HeadersInit): Response {
  const basliklar = new Headers(ekBasliklar);
  basliklar.set("Cache-Control", "no-store");
  return Response.json(govde, { status: durum, headers: basliklar });
}

export function hataYaniti(durum: number, kod: string, mesaj: string): Response {
  const ek = durum === 429 ? { "Retry-After": String(HIZ_SINIRLARI.teklif.pencereSn) } : undefined;
  return jsonYanit({ hata: { kod, mesaj } }, durum, ek);
}
