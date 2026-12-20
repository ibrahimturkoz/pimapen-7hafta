import type { Metadata } from "next";
import Link from "next/link";
import { DurumFiltresi, Sayfalama } from "@/components/panel/liste-araclari";
import { PanelOzeti } from "@/components/panel/panel-ozeti";
import { TEKLIF_DURUM_TONU } from "@/components/takip/durum-rozeti";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { panelOturumu } from "@/lib/auth/sunucu";
import { TEKLIF_DURUM_ETIKETI, TEKLIF_DURUMLARI, type TeklifDurumu } from "@/lib/durumlar";
import {
  kisaGunMetni,
  listeAdresi,
  listeFiltresiOku,
  type AramaParametreleri,
  type PanelTeklifi,
} from "@/lib/panel/liste";
import { panelOzetiOku, teklifleriListele } from "@/lib/panel/sorgular";
import { kurusMetni } from "@/lib/pricing";

export const metadata: Metadata = { title: "Teklifler" };

const YOL = "/panel";

function DurumRozeti({ durum }: { durum: TeklifDurumu }) {
  return <Badge tone={TEKLIF_DURUM_TONU[durum]}>{TEKLIF_DURUM_ETIKETI[durum]}</Badge>;
}

function SiparisBagi({ teklif }: { teklif: PanelTeklifi }) {
  if (!teklif.siparisId) return <span className="text-muted">—</span>;
  return (
    <Link
      href={`/panel/siparisler/${teklif.siparisId}`}
      className="min-h-touch inline-flex items-center"
      aria-label={`${teklif.musteriAd} siparişini aç`}
    >
      Siparişi aç
    </Link>
  );
}

export default async function TekliflerSayfasi({
  searchParams,
}: {
  searchParams: Promise<AramaParametreleri>;
}) {
  const oturum = await panelOturumu();
  if (!oturum) return null;

  const filtre = listeFiltresiOku(await searchParams, TEKLIF_DURUMLARI);
  const [{ kayitlar, sonrakiVar }, ozet] = await Promise.all([
    teklifleriListele(oturum, filtre),
    panelOzetiOku(oturum),
  ]);

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1>Teklifler</h1>
        <p className="text-muted">Müşterilerinizin istediği teklifler, en yeniden eskiye.</p>
      </header>

      <PanelOzeti ozet={ozet} />

      <DurumFiltresi
        yol={YOL}
        secili={filtre.durum}
        durumlar={TEKLIF_DURUMLARI}
        etiketler={TEKLIF_DURUM_ETIKETI}
      />

      {kayitlar.length === 0 ? (
        <BosListe durum={filtre.durum} sayfa={filtre.sayfa} slug={oturum.atolye.slug} />
      ) : (
        <>
          <ul aria-label="Teklifler" className="flex flex-col gap-3 md:hidden">
            {kayitlar.map((t) => (
              <li key={t.id} className="border-border flex flex-col gap-2 rounded-lg border p-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="font-semibold">{t.musteriAd}</span>
                  <DurumRozeti durum={t.durum} />
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-muted text-sm">{kisaGunMetni(t.olusturma)}</span>
                  <span className="font-semibold tabular-nums">{kurusMetni(t.toplamKurus)}</span>
                </div>
                {t.siparisId && <SiparisBagi teklif={t} />}
              </li>
            ))}
          </ul>

          <table className="hidden w-full border-collapse text-left md:table">
            <caption className="sr-only">Teklifler</caption>
            <thead>
              <tr className="border-border-strong text-muted border-b text-sm">
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Müşteri
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Tarih
                </th>
                <th scope="col" className="py-2 pr-4 font-semibold">
                  Durum
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-semibold">
                  Tutar
                </th>
                <th scope="col" className="py-2 font-semibold">
                  Sipariş
                </th>
              </tr>
            </thead>
            <tbody>
              {kayitlar.map((t) => (
                <tr key={t.id} className="border-border border-b">
                  <th scope="row" className="py-2 pr-4 font-semibold">
                    {t.musteriAd}
                  </th>
                  <td className="py-2 pr-4">{kisaGunMetni(t.olusturma)}</td>
                  <td className="py-2 pr-4">
                    <DurumRozeti durum={t.durum} />
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">{kurusMetni(t.toplamKurus)}</td>
                  <td className="py-2">
                    <SiparisBagi teklif={t} />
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

function BosListe({
  durum,
  sayfa,
  slug,
}: {
  durum: TeklifDurumu | null;
  sayfa: number;
  slug: string;
}) {
  const bag = buttonClasses({ variant: "secondary" });
  if (sayfa > 1) {
    return (
      <EmptyState
        title="Bu sayfada teklif yok"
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
        title={`"${TEKLIF_DURUM_ETIKETI[durum]}" durumunda teklif yok`}
        description="Başka bir durum seçin ya da tüm teklifleri görün."
        action={
          <Link href={YOL} className={bag}>
            Tüm teklifler
          </Link>
        }
      />
    );
  }
  return (
    <EmptyState
      title="Henüz teklif yok"
      description="Müşterileriniz teklif sayfanızdan ölçü yazarak fiyat alır; gelen teklifler burada listelenir. Bağlantıyı WhatsApp durumunuzda ya da kartvizitinizde paylaşın."
      action={
        <Link href={`/${slug}/teklif`} className={bag}>
          Teklif sayfanızı açın
        </Link>
      }
    />
  );
}
