import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SiparisDurumFormu } from "@/components/panel/siparis-durum-formu";
import { SiparisDurumRozeti } from "@/components/takip/durum-rozeti";
import { panelOturumu } from "@/lib/auth/sunucu";
import { SIPARIS_DURUM_ETIKETI } from "@/lib/durumlar";
import { kisaGunMetni } from "@/lib/panel/liste";
import { siparisDetayiOku } from "@/lib/panel/sorgular";
import { olcuMetni } from "@/lib/pdf";
import { kurusMetni } from "@/lib/pricing";
import { zamanMetni } from "@/lib/talep/takip";

// Başlık müşteri adından üretilmez: sekme adı ve tarayıcı geçmişinde kişisel bilgi görünmez.
export const metadata: Metadata = { title: "Sipariş" };

type Props = { params: Promise<{ id: string }> };

export default async function SiparisDetaySayfasi({ params }: Props) {
  const oturum = await panelOturumu();
  if (!oturum) return null;

  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const siparis = await siparisDetayiOku(oturum, id.data);
  if (!siparis) notFound();

  return (
    <>
      <div>
        <Link href="/panel/siparisler" className="min-h-touch inline-flex items-center">
          ← Siparişler
        </Link>
      </div>

      <header className="flex flex-col gap-2">
        <h1>{siparis.musteriAd}</h1>
        <p className="text-muted">Sipariş tarihi: {kisaGunMetni(siparis.olusturma)}</p>
        <div>
          <SiparisDurumRozeti durum={siparis.durum} />
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="durum-baslik" className="flex flex-col gap-3">
          <h2 id="durum-baslik">Durumu güncelle</h2>
          <SiparisDurumFormu
            siparisId={siparis.id}
            durum={siparis.durum}
            sonrakiDurumlar={siparis.sonrakiDurumlar}
          />
        </section>

        <section
          aria-labelledby="ozet-baslik"
          className="border-border flex flex-col gap-3 rounded-lg border p-4"
        >
          <h2 id="ozet-baslik">Özet</h2>
          {siparis.musteriTelefon && (
            <p>
              Telefon:{" "}
              <a
                href={`tel:${siparis.musteriTelefon.replace(/[^\d+]/g, "")}`}
                className="min-h-touch inline-flex items-center"
              >
                {siparis.musteriTelefon}
              </a>
            </p>
          )}
          <ul aria-label="Kalemler" className="divide-border flex flex-col divide-y">
            {siparis.kalemler.map((k, i) => (
              <li key={i} className="flex flex-col py-2">
                <span className="font-semibold">{k.urunAdi}</span>
                <span className="text-muted text-sm">
                  {olcuMetni(k)} · {k.adet} adet
                </span>
              </li>
            ))}
          </ul>
          <p className="border-border-strong flex items-baseline justify-between gap-4 border-t pt-3 font-semibold">
            <span>Toplam</span>
            <span className="tabular-nums">{kurusMetni(siparis.toplamKurus)}</span>
          </p>
        </section>
      </div>

      <section aria-labelledby="gecmis-baslik" className="flex flex-col gap-3">
        <h2 id="gecmis-baslik">Durum geçmişi</h2>
        {siparis.gecmis.length === 0 ? (
          <p className="text-muted">Henüz kayıt yok.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {siparis.gecmis.map((g, i) => (
              <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  {g.onceki
                    ? `${SIPARIS_DURUM_ETIKETI[g.onceki]} → ${SIPARIS_DURUM_ETIKETI[g.yeni]}`
                    : SIPARIS_DURUM_ETIKETI[g.yeni]}
                </span>
                <time dateTime={g.zaman} className="text-muted text-sm">
                  {zamanMetni(g.zaman)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
