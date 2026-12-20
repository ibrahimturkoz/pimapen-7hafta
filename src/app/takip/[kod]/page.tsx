import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { TeklifDurumRozeti } from "@/components/takip/durum-rozeti";
import { SiparisZamanCizelgesi } from "@/components/takip/siparis-zaman-cizelgesi";
import { OnaySonucu, TeklifOnay } from "@/components/takip/teklif-onay";
import { PdfIndir } from "@/components/talep/pdf-indir";
import { Alert } from "@/components/ui/alert";
import { ErrorState } from "@/components/ui/error-state";
import { gunMetni, olcuMetni } from "@/lib/pdf";
import { DOKUM_BASLIKLARI, kurusMetni } from "@/lib/pricing";
import { hizSiniriniTuket } from "@/lib/talep/istek";
import { takipGorunumuneDonustur, type TakipGorunumu } from "@/lib/talep/takip";
import { takipKoduylaTakipOku } from "@/lib/talep/teklif-db";
import { takipKoduSemasi } from "@/lib/talep/teklif-oku";

type Props = { params: Promise<{ kod: string }> };

// Başlık teklif içeriğinden üretilmez: sekme adı ve geçmişte kişisel bilgi görünmez.
export const metadata: Metadata = {
  title: "Teklifiniz",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

function AtolyeyiArayin({ atolye }: { atolye: TakipGorunumu["atolye"] }) {
  if (!atolye.telefon) return <>atölyeyle iletişime geçin</>;
  return (
    <>
      atölyeyi <a href={`tel:${atolye.telefon.replace(/[^\d+]/g, "")}`}>{atolye.telefon}</a>{" "}
      numarasından arayın
    </>
  );
}

function DurumBolumu({ gorunum, takipKodu }: { gorunum: TakipGorunumu; takipKodu: string }) {
  if (gorunum.onaylanabilir) {
    return (
      <section aria-labelledby="onay-baslik" className="flex flex-col gap-3">
        <h2 id="onay-baslik">Onay</h2>
        <TeklifOnay takipKodu={takipKodu} toplamKurus={gorunum.toplamKurus} />
      </section>
    );
  }

  if (gorunum.durum === "onaylandi") {
    return (
      <section aria-labelledby="siparis-baslik" className="flex flex-col gap-4">
        <OnaySonucu takipKodu={takipKodu}>
          <Alert tone="success" title="Siparişiniz alındı">
            Teklifi onayladınız. Atölye üretim planını sizinle paylaşacak; aşamaları bu sayfadan
            izleyebilirsiniz.
          </Alert>
        </OnaySonucu>
        <h2 id="siparis-baslik">Sipariş durumu</h2>
        {gorunum.siparis ? (
          <SiparisZamanCizelgesi adimlar={gorunum.siparis.adimlar} />
        ) : (
          <p className="text-muted">Sipariş kaydı hazırlanıyor. Birkaç dakika sonra sayfayı yenileyin.</p>
        )}
      </section>
    );
  }

  if (gorunum.durum === "suresi_doldu") {
    return (
      <Alert tone="warning" title="Teklifin süresi doldu">
        Bu teklif {gunMetni(gorunum.gecerlilikTarihi)} tarihine kadar geçerliydi ve artık
        onaylanamaz. Güncel fiyat için <AtolyeyiArayin atolye={gorunum.atolye} /> ya da yeni teklif
        isteyin.
      </Alert>
    );
  }

  return (
    <Alert tone="danger" title="Teklif onaylanamıyor">
      Bu teklif atölye tarafından kapatıldı. Ayrıntı için <AtolyeyiArayin atolye={gorunum.atolye} />.
    </Alert>
  );
}

export default async function TakipSayfasi({ params }: Props) {
  const { kod } = await params;
  const takipKodu = takipKoduSemasi.safeParse(kod);
  if (!takipKodu.success) notFound();

  if (!(await hizSiniriniTuket(await headers(), "takip"))) {
    return (
      <ErrorState
        title="Çok fazla deneme yapıldı"
        description="Güvenliğiniz için kısa bir ara verdik. 10 dakika sonra sayfayı yenileyin."
      />
    );
  }

  const satir = await takipKoduylaTakipOku(takipKodu.data);
  if (!satir) notFound();
  const gorunum = takipGorunumuneDonustur(satir);

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1>Teklifiniz</h1>
        <p className="text-muted">
          {gorunum.atolye.ad} · {gunMetni(gorunum.teklifTarihi)}
        </p>
        <div>
          <TeklifDurumRozeti durum={gorunum.durum} />
        </div>
      </header>

      <section
        aria-labelledby="ozet-baslik"
        className="border-border flex flex-col gap-4 rounded-lg border p-4"
      >
        <h2 id="ozet-baslik">Özet</h2>
        <ul aria-label="Teklif kalemleri" className="divide-border flex flex-col divide-y">
          {gorunum.kalemler.map((k, i) => (
            <li key={i} className="flex items-start justify-between gap-4 py-2">
              <div className="flex flex-col">
                <span className="font-semibold">{k.urunAdi}</span>
                <span className="text-muted text-sm">
                  {olcuMetni(k)} · {k.adet} adet
                </span>
                {k.secenekler.length > 0 && (
                  <span className="text-muted text-sm">{k.secenekler.join(", ")}</span>
                )}
              </div>
              <span className="shrink-0 tabular-nums">
                <span className="sr-only">{DOKUM_BASLIKLARI.tutar}: </span>
                {kurusMetni(k.tutarKurus)}
              </span>
            </li>
          ))}
        </ul>
        <p className="border-border-strong flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
          <span>{DOKUM_BASLIKLARI.toplam}</span>
          <span className="text-lg tabular-nums">{kurusMetni(gorunum.toplamKurus)}</span>
        </p>
        <p className="text-muted text-sm">
          Geçerlilik: {gunMetni(gorunum.gecerlilikTarihi)} tarihine kadar.
        </p>
      </section>

      <DurumBolumu gorunum={gorunum} takipKodu={takipKodu.data} />

      <PdfIndir takipKodu={takipKodu.data} variant="secondary" />
    </>
  );
}
