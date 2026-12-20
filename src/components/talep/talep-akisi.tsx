"use client";

import "@/lib/zod-istemci";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SkeletonText } from "@/components/ui/skeleton";
import type { CikarmaSonucu } from "@/lib/ai/cikar";
import type { AiKatalogu } from "@/lib/ai/katalog";
import type { OnaylananTalep } from "@/lib/ai/sohbet";
import type { Musteri, TeklifIstegi, TeklifOzeti as Ozet } from "@/lib/talep/sema";
import { AiSohbet } from "./ai-sohbet";
import type { IletisimDegerleri } from "./iletisim-formu";

// Sonraki adımlar açılışta görünmez; kodları (zod şemaları dahil) ilk boyamayı geciktirmesin.
const IletisimFormu = dynamic(() => import("./iletisim-formu").then((m) => m.IletisimFormu), {
  loading: () => <SkeletonText />,
});
const TeklifOzeti = dynamic(() => import("./teklif-ozeti").then((m) => m.TeklifOzeti), {
  loading: () => <SkeletonText label="Teklif özeti yükleniyor…" />,
});

type Adim = "sohbet" | "iletisim" | "ozet";
type Hata = { mesaj: string; duzenle: boolean };

const BASLIK: Record<Adim, string> = {
  sohbet: "1. Ne yaptırmak istiyorsunuz?",
  iletisim: "2. İletişim bilgileriniz",
  ozet: "Teklif özeti",
};

const mm = new Intl.NumberFormat("tr-TR");

async function jsonGonder(adres: string, govde: unknown): Promise<Response> {
  return fetch(adres, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(govde),
  });
}

// Adımlar arasında geçişte önceki adım kaldırılmaz, gizlenir: girilen bilgiler kaybolmaz.
export function TalepAkisi({
  atolye,
  atolyeAdi,
  katalog,
}: {
  atolye: string;
  atolyeAdi: string;
  katalog: AiKatalogu;
}) {
  const baslikRef = useRef<HTMLHeadingElement>(null);
  const ilkCizim = useRef(true);
  const [adim, setAdim] = useState<Adim>("sohbet");
  const [talep, setTalep] = useState<{ talep: OnaylananTalep; metin: string | null } | null>(null);
  const [iletisim, setIletisim] = useState<IletisimDegerleri>({ ad: "", telefon: "", eposta: "" });
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<Hata | null>(null);
  const [ozet, setOzet] = useState<Ozet | null>(null);

  useEffect(() => {
    if (ilkCizim.current) {
      ilkCizim.current = false;
      return;
    }
    baslikRef.current?.focus();
  }, [adim]);

  async function cikar(metin: string): Promise<CikarmaSonucu> {
    const yanit = await jsonGonder("/api/teklif/oku", { atolye, metin });
    if (!yanit.ok) throw new Error(String(yanit.status));
    return (await yanit.json()) as CikarmaSonucu;
  }

  function talebiOnayla(onaylanan: OnaylananTalep, metin: string | null) {
    setTalep({ talep: onaylanan, metin });
    setHata(null);
    setAdim("iletisim");
  }

  async function teklifiGonder(musteri: Musteri) {
    if (!talep) return;
    setGonderiliyor(true);
    setHata(null);
    const govde: TeklifIstegi = {
      atolye,
      musteri,
      talepMetni: talep.metin ?? undefined,
      talep: talep.talep,
    };
    try {
      const yanit = await jsonGonder("/api/teklif", govde);
      const veri: unknown = await yanit.json().catch(() => null);
      if (yanit.ok) {
        setOzet(veri as Ozet);
        setAdim("ozet");
        return;
      }
      const mesaj = (veri as { hata?: { mesaj?: string } } | null)?.hata?.mesaj;
      setHata({
        mesaj: mesaj ?? "Teklif gönderilemedi. Birazdan tekrar deneyin.",
        duzenle: yanit.status === 422,
      });
    } catch {
      setHata({
        mesaj:
          "Bağlantı kurulamadı. Bilgileriniz duruyor; internetinizi kontrol edip tekrar gönderin.",
        duzenle: false,
      });
    } finally {
      setGonderiliyor(false);
    }
  }

  const urunAdi = katalog.urunler.find((u) => u.kod === talep?.talep.urunKodu)?.ad;

  return (
    <section aria-labelledby="talep-adim-basligi" className="flex flex-col gap-4">
      <h2 id="talep-adim-basligi" ref={baslikRef} tabIndex={-1}>
        {BASLIK[adim]}
      </h2>

      <div hidden={adim !== "sohbet"}>
        <AiSohbet katalog={katalog} cikar={cikar} onOnay={talebiOnayla} />
      </div>

      {adim === "iletisim" && talep && (
        <>
          <p className="bg-surface rounded-md px-4 py-3">
            {urunAdi} · {mm.format(talep.talep.genislikMm)} × {mm.format(talep.talep.yukseklikMm)}{" "}
            mm · {talep.talep.adet} adet
          </p>
          {hata && (
            <Alert
              tone="danger"
              title="Teklif oluşturulamadı"
              action={
                hata.duzenle && (
                  <Button variant="secondary" onClick={() => setAdim("sohbet")}>
                    Ürün ve ölçüleri düzenle
                  </Button>
                )
              }
            >
              {hata.mesaj}
            </Alert>
          )}
          <IletisimFormu
            degerler={iletisim}
            onDegisim={setIletisim}
            gonderiliyor={gonderiliyor}
            onGonder={teklifiGonder}
            onGeri={() => setAdim("sohbet")}
          />
        </>
      )}

      {adim === "ozet" && ozet && <TeklifOzeti ozet={ozet} atolyeAdi={atolyeAdi} />}
    </section>
  );
}
