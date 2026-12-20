import Link from "next/link";
import type { ReactNode } from "react";
import { SIPARIS_DURUM_ETIKETI } from "@/lib/durumlar";
import type { PanelOzeti as Ozet } from "@/lib/panel/liste";
import { kurusMetni } from "@/lib/pricing";

function OzetKarti({
  href,
  baslik,
  sayi,
  children,
}: {
  href: string;
  baslik: string;
  sayi: number;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        className="border-border text-fg hover:bg-surface flex h-full flex-col gap-1 rounded-lg border p-4 no-underline"
      >
        <span className="text-muted text-sm font-semibold">{baslik}</span>
        <span className="text-2xl font-semibold tabular-nums">{sayi}</span>
        <span className="text-muted text-sm">{children}</span>
      </Link>
    </li>
  );
}

export function PanelOzeti({ ozet }: { ozet: Ozet }) {
  const { alindi, uretimde, hazir } = ozet.siparisler;
  return (
    <section aria-labelledby="ozet-baslik" className="flex flex-col gap-3">
      <h2 id="ozet-baslik" className="sr-only">
        Özet
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        <OzetKarti
          href="/panel?durum=gonderildi"
          baslik="Onay bekleyen teklif"
          sayi={ozet.bekleyenTeklif}
        >
          {ozet.bekleyenTeklif > 0
            ? `Toplam ${kurusMetni(ozet.bekleyenTutarKurus)}`
            : "Süresi geçmemiş bekleyen teklif yok"}
        </OzetKarti>
        <OzetKarti href="/panel/siparisler" baslik="Aktif sipariş" sayi={ozet.aktifSiparis}>
          Yeni {alindi} · {SIPARIS_DURUM_ETIKETI.uretimde} {uretimde} · Hazır {hazir}
        </OzetKarti>
      </ul>
    </section>
  );
}
