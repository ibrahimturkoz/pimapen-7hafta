import { teklifPdfOlustur } from "@/lib/pdf/olustur";
import { hizSiniriniTuket } from "@/lib/talep/istek";
import { teklifPdfYaniti } from "@/lib/talep/pdf-yaniti";
import { takipKoduylaTeklifOku } from "@/lib/talep/teklif-db";

export async function GET(istek: Request, { params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  return teklifPdfYaniti(kod, {
    hizSiniri: () => hizSiniriniTuket(istek, "pdf"),
    oku: takipKoduylaTeklifOku,
    olustur: teklifPdfOlustur,
  });
}
