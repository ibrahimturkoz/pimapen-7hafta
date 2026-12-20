import type { Metadata } from "next";
import Link from "next/link";
import { DurumFiltresi, Sayfalama } from "@/components/panel/liste-araclari";
import { SiparisDurumRozeti } from "@/components/takip/durum-rozeti";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { panelOturumu } from "@/lib/auth/sunucu";
import { SIPARIS_DURUM_ETIKETI, SIPARIS_DURUMLARI, type SiparisDurumu } from "@/lib/durumlar";
import {
  kisaGunMetni,
  listeAdresi,
  listeFiltresiOku,
  type AramaParametreleri,
} from "@/lib/panel/liste";
import { siparisleriListele } from "@/lib/panel/sorgular";
import { kurusMetni } from "@/lib/pricing";

export const metadata: Metadata = { title: "Siparişler" };

const YOL = "/panel/siparisler";

export default async function SiparislerSayfasi({
  searchParams,
}: {
  searchParams: Promise<AramaParametreleri>;
}) {
  const oturum = await panelOturumu();
  if (!oturum) return null;

  const filtre = listeFiltresiOku(await searchParams, SIPARIS_DURUMLARI);
  const { kayitlar, sonrakiVar } = await siparisleriListele(oturum, filtre);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1>Siparişler</h1>
        <p className="text-muted">Onaylanan teklifler. Durumu değiştirmek için siparişi açın.</p>
      </header>

      <DurumFiltresi
        yol={YOL}
        secili={filtre.durum}
        durumlar={SIPARIS_DURUMLARI}
        etiketler={SIPARIS_DURUM_ETIKETI}
      />

      {kayitlar.length === 0 ? (
        <BosListe durum={filtre.durum} sayfa={filtre.sayfa} />
      ) : (
        <>
          <ul aria-label="Siparişler" className="flex flex-col gap-3 md:hidden">
            {kayitlar.map((s) => (
              <li key={s.id}>
                <Link
                  href={`${YOL}/${s.id}`}
                  className="border-border text-fg hover:bg-surface flex flex-col gap-2 rounded-lg border p-4 no-underline"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{s.musteriAd}</span>
                    <SiparisDurumRozeti durum={s.durum} />
                  </span>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-muted text-sm">{kisaGunMetni(s.olusturma)}</span>
                    <span className="font-semibold tabular-nums">{kurusMetni(s.toplamKurus)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <table className="hidden w-full border-collapse text-left md:table">
            <caption className="sr-only">Siparişler</caption>
            <thead>
              <tr className="border-border-strong text-muted border-b text-sm">
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Müşteri
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Sipariş tarihi
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Durum
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">
                  Tutar
                </th>
                <th scope="col" className="py-2 font-semibold">
                  <span className="sr-only">İşlem</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {kayitlar.map((s) => (
                <tr key={s.id} className="border-border border-b">
                  <th scope="row" className="py-2 pr-4 font-semibold">
                    {s.musteriAd}
                  </th>
                  <td className="py-2 pr-4">{kisaGunMetni(s.olusturma)}</td>
                  <td className="py-2 pr-4">
                    <SiparisDurumRozeti durum={s.durum} />
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">{kurusMetni(s.toplamKurus)}</td>
                  <td className="py-2">
                    <Link
                      href={`${YOL}/${s.id}`}
                      className="min-h-touch inline-flex items-center"
                      aria-label={`${s.musteriAd} siparişini aç`}
                    >
                      Aç
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <Sayfalama yol={YOL} filtre={filtre} sonrakiVar={sonrakiVar} />
    </>
  );
}

function BosListe({ durum, sayfa }: { durum: SiparisDurumu | null; sayfa: number }) {
  const bag = buttonClasses({ variant: "secondary" });
  if (sayfa > 1) {
    return (
      <EmptyState
        title="Bu sayfada sipariş yok"
        description="Listenin sonuna geldiniz."
        action={
          <Link href={listeAdresi(YOL, { durum, sayfa: 1 })} className={bag}>
            İlk sayfaya dön
          </Link>
        }
      />
    );
  }
  if (durum) {
    return (
      <EmptyState
        title={`"${SIPARIS_DURUM_ETIKETI[durum]}" durumunda sipariş yok`}
        description="Başka bir durum seçin ya da tüm siparişleri görün."
        action={
          <Link href={YOL} className={bag}>
            Tüm siparişler
          </Link>
        }
      />
    );
  }
  return (
    <EmptyState
      title="Henüz sipariş yok"
      description="Müşteri teklifi onayladığında sipariş burada açılır. Bekleyen teklifler için müşterinizi arayıp hatırlatabilirsiniz."
      action={
        <Link href="/panel?durum=gonderildi" className={bag}>
          Onay bekleyen teklifler
        </Link>
      }
    />
  );
}
