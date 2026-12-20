import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AktiflikFormu } from "@/components/yonetim/aktiflik-formu";
import { KuralFormu } from "@/components/yonetim/kural-formu";
import { UrunDurumRozeti } from "@/components/yonetim/urun-durumu";
import { UrunFormu } from "@/components/yonetim/urun-formu";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { panelOturumu } from "@/lib/auth/sunucu";
import { birimFiyatMetni, kurustanTlMetni, MAX_KURAL_SAYISI } from "@/lib/pricing";
import { HESAP_TURU_ACIKLAMASI, idSemasi } from "@/lib/yonetim/sema";
import { urunDetayiOku, type YonetimKurali } from "@/lib/yonetim/sorgular";

export const metadata: Metadata = { title: "Ürün" };

type Props = { params: Promise<{ id: string }> };

function KuralSatiri({
  urunId,
  kural,
  sahip,
}: {
  urunId: string;
  kural: YonetimKurali;
  sahip: boolean;
}) {
  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <span className="font-semibold">{kural.ad}</span>
        <span className="font-semibold tabular-nums">{birimFiyatMetni(kural)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={kural.zorunlu ? "info" : "neutral"}>
          {kural.zorunlu ? "Zorunlu" : "Seçenek"}
        </Badge>
        {!kural.aktif && <Badge tone="warning">Pasif</Badge>}
        <span className="text-muted text-sm">{HESAP_TURU_ACIKLAMASI[kural.hesapTuru]}</span>
      </div>
      {sahip && (
        <details className="group">
          <summary className="min-h-touch text-primary inline-flex cursor-pointer items-center font-semibold">
            {kural.ad} kuralını düzenle
          </summary>
          <div className="border-border mt-2 flex flex-col gap-6 rounded-lg border p-4">
            <KuralFormu
              urunId={urunId}
              kuralId={kural.id}
              baslangic={{
                ad: kural.ad,
                hesapTuru: kural.hesapTuru,
                birimFiyat: kurustanTlMetni(kural.birimFiyatKurus),
                zorunlu: kural.zorunlu ? "evet" : "",
              }}
            />
            <AktiflikFormu tur="kural" id={kural.id} ad={kural.ad} aktif={kural.aktif} />
          </div>
        </details>
      )}
    </li>
  );
}

export default async function UrunSayfasi({ params }: Props) {
  const oturum = await panelOturumu();
  if (!oturum) return null;

  const id = idSemasi.safeParse((await params).id);
  if (!id.success) notFound();
  const urun = await urunDetayiOku(oturum, id.data);
  if (!urun) notFound();

  const sahip = oturum.atolye.rol === "sahip";
  const kuralEklenebilir = sahip && urun.kurallar.length < MAX_KURAL_SAYISI;

  return (
    <>
      <div>
        <Link href="/panel/urunler" className="min-h-touch inline-flex items-center">
          ← Ürünler
        </Link>
      </div>

      <header className="flex flex-col gap-2">
        <h1>{urun.ad}</h1>
        <div>
          <UrunDurumRozeti aktif={urun.aktif} musteriyeAcik={urun.musteriyeAcik} />
        </div>
      </header>

      {urun.aktif && !urun.musteriyeAcik && (
        <Alert tone="warning" title="Müşteri bu ürünü göremiyor">
          Fiyat hesaplanabilmesi için en az bir aktif, zorunlu fiyat kuralı gerekir. Örneğin
          &ldquo;Metrekare fiyatı&rdquo; ekleyip &ldquo;Her teklife eklensin&rdquo; kutusunu
          işaretleyin.
        </Alert>
      )}
      {!sahip && (
        <Alert tone="info" title="Yalnız görüntüleme">
          Ürün ve fiyatları atölye sahibi değiştirebilir.
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <section aria-labelledby="kurallar-baslik" className="flex flex-col gap-3">
          <h2 id="kurallar-baslik">Fiyat kuralları</h2>
          {urun.kurallar.length === 0 ? (
            <p className="text-muted">Henüz fiyat kuralı yok.</p>
          ) : (
            <ul aria-label="Fiyat kuralları" className="divide-border flex flex-col divide-y">
              {urun.kurallar.map((k) => (
                <KuralSatiri key={k.id} urunId={urun.id} kural={k} sahip={sahip} />
              ))}
            </ul>
          )}
        </section>

        {kuralEklenebilir && (
          <Card
            title="Fiyat kuralı ekle"
            description="Fiyatı sistem hesaplar: kural türü ve birim fiyat, müşterinin ölçüsüyle çarpılır."
          >
            <KuralFormu urunId={urun.id} birincil />
          </Card>
        )}
      </div>

      {sahip && (
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <Card title="Ürün bilgileri">
            <UrunFormu
              urunId={urun.id}
              birincil={false}
              baslangic={{
                ad: urun.ad,
                aciklama: urun.aciklama ?? "",
                minGenislikMm: String(urun.minGenislikMm),
                maxGenislikMm: String(urun.maxGenislikMm),
                minYukseklikMm: String(urun.minYukseklikMm),
                maxYukseklikMm: String(urun.maxYukseklikMm),
              }}
            />
          </Card>
          <Card
            title={urun.aktif ? "Ürünü pasifleştir" : "Ürün pasif"}
            description={
              urun.aktif
                ? "Ürün silinmez; müşteri sayfasından kalkar. Eski teklifler ve siparişler olduğu gibi kalır."
                : "Ürün müşteri sayfasında görünmüyor. Etkinleştirince yeniden teklif alınır."
            }
          >
            <AktiflikFormu tur="urun" id={urun.id} ad={urun.ad} aktif={urun.aktif} />
          </Card>
        </div>
      )}
    </>
  );
}
