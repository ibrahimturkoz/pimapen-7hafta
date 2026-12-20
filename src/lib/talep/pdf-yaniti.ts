import { pdfDosyaAdi, type TeklifPdfVerisi } from "@/lib/pdf";
import { HIZ_SINIRLARI } from "./sinirlar";
import { pdfVerisineDonustur, takipKoduSemasi } from "./teklif-oku";

export type PdfBagimliliklari = {
  hizSiniri: () => Promise<boolean>;
  oku: (takipKodu: string) => Promise<unknown | null>;
  olustur: (veri: TeklifPdfVerisi) => Promise<Uint8Array<ArrayBuffer>>;
};

// Teklif kişiye özeldir: hiçbir ara önbellekte tutulmaz, arama motoruna ve başka siteye sızmaz.
const OZEL_BASLIKLAR = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
} as const;

function hataYaniti(durum: number, kod: string, mesaj: string, ek?: Record<string, string>) {
  return Response.json(
    { hata: { kod, mesaj } },
    { status: durum, headers: { ...OZEL_BASLIKLAR, ...ek } },
  );
}

// Geçersiz biçim ile olmayan kod aynı yanıtı alır: kodun varlığı dışarıdan ayırt edilemez.
const bulunamadi = () =>
  hataYaniti(
    404,
    "TEKLIF_YOK",
    "Teklif bulunamadı. Bağlantıyı kontrol edin ya da atölyeden yeni bağlantı isteyin.",
  );

export async function teklifPdfYaniti(
  takipKodu: string,
  { hizSiniri, oku, olustur }: PdfBagimliliklari,
): Promise<Response> {
  const kod = takipKoduSemasi.safeParse(takipKodu);
  if (!kod.success) return bulunamadi();

  if (!(await hizSiniri())) {
    return hataYaniti(
      429,
      "COK_FAZLA_ISTEK",
      "Çok fazla indirme denendi. 10 dakika sonra tekrar deneyin.",
      { "Retry-After": String(HIZ_SINIRLARI.pdf.pencereSn) },
    );
  }

  try {
    const satir = await oku(kod.data);
    if (!satir) return bulunamadi();

    const veri = pdfVerisineDonustur(satir);
    const pdf = await olustur(veri);
    return new Response(pdf, {
      status: 200,
      headers: {
        ...OZEL_BASLIKLAR,
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdfDosyaAdi(veri)}"`,
        "Content-Length": String(pdf.byteLength),
      },
    });
  } catch (hata) {
    console.error("teklif_pdf", hata instanceof Error ? hata.name : "bilinmiyor");
    return hataYaniti(500, "PDF_HATASI", "PDF şu an hazırlanamadı. Birazdan tekrar deneyin.");
  }
}
