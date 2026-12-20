// Teklif kişiye özeldir: hiçbir ara önbellekte tutulmaz, arama motoruna ve başka siteye sızmaz.
export const OZEL_BASLIKLAR = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
} as const;

export function ozelJsonYanit(govde: unknown, durum: number, ek?: Record<string, string>) {
  return Response.json(govde, { status: durum, headers: { ...OZEL_BASLIKLAR, ...ek } });
}

export function ozelHataYaniti(
  durum: number,
  kod: string,
  mesaj: string,
  ek?: Record<string, string>,
) {
  return ozelJsonYanit({ hata: { kod, mesaj } }, durum, ek);
}

// Geçersiz biçim ile olmayan kod aynı yanıtı alır: kodun varlığı dışarıdan ayırt edilemez.
export const bulunamadiYaniti = () =>
  ozelHataYaniti(
    404,
    "TEKLIF_YOK",
    "Teklif bulunamadı. Bağlantıyı kontrol edin ya da atölyeden yeni bağlantı isteyin.",
  );
