import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { birimFiyatMetni, DOKUM_BASLIKLARI, kurusMetni, miktarMetni } from "@/lib/pricing";
import type { TeklifOzeti as Ozet } from "@/lib/talep/sema";
import { PdfIndir } from "./pdf-indir";

const mm = new Intl.NumberFormat("tr-TR");

export function TeklifOzeti({ ozet, atolyeAdi }: { ozet: Ozet; atolyeAdi: string }) {
  return (
    <div className="flex flex-col gap-4">
      <Alert tone="success" title="Teklifiniz hazır">
        Talebiniz {atolyeAdi} atölyesine iletildi. Atölye ölçüleri teyit etmek için sizinle
        iletişime geçecek.
      </Alert>

      <section className="border-border flex flex-col gap-4 rounded-lg border p-4">
        <header className="flex flex-col gap-1">
          <h3>{ozet.urunAdi}</h3>
          <p className="text-muted">
            {mm.format(ozet.genislikMm)} × {mm.format(ozet.yukseklikMm)} mm · {ozet.adet} adet
          </p>
        </header>

        <ul aria-label="Fiyat dökümü" className="divide-border flex flex-col divide-y">
          {ozet.satirlar.map((s) => (
            <li key={s.kod} className="flex items-start justify-between gap-4 py-2">
              <div className="flex flex-col">
                <span>{s.ad}</span>
                <span className="text-muted text-sm">
                  <span className="sr-only">{DOKUM_BASLIKLARI.miktar}: </span>
                  {miktarMetni(s)}
                  {s.hesapTuru !== "sabit" && ` × ${birimFiyatMetni(s)}`}
                </span>
              </div>
              <span className="shrink-0 tabular-nums">
                <span className="sr-only">{DOKUM_BASLIKLARI.tutar}: </span>
                {kurusMetni(s.tutarKurus)}
              </span>
            </li>
          ))}
        </ul>

        <p className="border-border-strong flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
          <span>{DOKUM_BASLIKLARI.toplam}</span>
          <span className="text-lg tabular-nums">{kurusMetni(ozet.toplamKurus)}</span>
        </p>
      </section>

      <PdfIndir takipKodu={ozet.takipKodu} />

      <p className="text-muted text-sm">
        Teklifi onaylamak ve siparişinizi izlemek için{" "}
        <Link href={`/takip/${encodeURIComponent(ozet.takipKodu)}`}>teklif sayfanızı açın</Link>.
        Bağlantıyı saklayın; size özeldir, başkasıyla paylaşmayın.
      </p>
    </div>
  );
}
