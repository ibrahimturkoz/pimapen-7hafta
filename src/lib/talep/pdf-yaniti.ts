import { pdfDosyaAdi, type TeklifPdfVerisi } from "@/lib/pdf";
import { bulunamadiYaniti, OZEL_BASLIKLAR, ozelHataYaniti } from "./ozel-yanit";
import { HIZ_SINIRLARI } from "./sinirlar";
import { pdfVerisineDonustur, takipKoduSemasi } from "./teklif-oku";

export type PdfBagimliliklari = {
  hizSiniri: () => Promise<boolean>;
  oku: (takipKodu: string) => Promise<unknown | null>;
  olustur: (veri: TeklifPdfVerisi) => Promise<Uint8Array<ArrayBuffer>>;
};

export async function teklifPdfYaniti(
  takipKodu: string,
  { hizSiniri, oku, olustur }: PdfBagimliliklari,
): Promise<Response> {
  const kod = takipKoduSemasi.safeParse(takipKodu);
  if (!kod.success) return bulunamadiYaniti();

  if (!(await hizSiniri())) {
    return ozelHataYaniti(
      429,
      "COK_FAZLA_ISTEK",
      "Çok fazla indirme denendi. 10 dakika sonra tekrar deneyin.",
      { "Retry-After": String(HIZ_SINIRLARI.pdf.pencereSn) },
    );
  }

  try {
    const satir = await oku(kod.data);
    if (!satir) return bulunamadiYaniti();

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
    return ozelHataYaniti(500, "PDF_HATASI", "PDF şu an hazırlanamadı. Birazdan tekrar deneyin.");
  }
}
