import { hizSiniriniTuket } from "@/lib/talep/istek";
import { teklifOnayYaniti } from "@/lib/talep/onay-yaniti";
import { takipKoduylaOnayla } from "@/lib/talep/teklif-db";

// Yalnız POST: GET ile (bağlantı önizlemesi, tarayıcı ön yüklemesi) onay verilemez.
export async function POST(istek: Request, { params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  return teklifOnayYaniti(istek, kod, {
    hizSiniri: () => hizSiniriniTuket(istek, "onay"),
    onayla: takipKoduylaOnayla,
  });
}
