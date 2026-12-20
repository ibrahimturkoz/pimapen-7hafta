"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { controlClasses, Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SkeletonText } from "@/components/ui/skeleton";
import type { CikarmaSonucu } from "@/lib/ai/cikar";
import type { AiKatalogu } from "@/lib/ai/katalog";
import { MAX_CEVAP_METNI, MAX_TALEP_METNI } from "@/lib/ai/sinirlar";
import {
  bosTaslak,
  cevabiIsle,
  eksikAlan,
  SORULAR,
  type OnaylananTalep,
  type Taslak,
} from "@/lib/ai/sohbet";
import { cn } from "@/lib/cn";

// Form yalnız onay ya da manuel adımda görünür; açılışta yüklenmez.
const TalepFormu = dynamic(() => import("./talep-formu").then((m) => m.TalepFormu), {
  loading: () => <SkeletonText label="Form yükleniyor…" />,
});

type Mesaj = { id: number; kim: "asistan" | "musteri"; metin: string };
type Asama = "metin" | "soru" | "onay" | "manuel";

const ILK_MESAJ =
  "Merhaba! Ne yaptırmak istediğinizi kendi cümlelerinizle yazın. Örneğin: 120x150 cm, 2 adet antrasit PVC pencere.";
const ONAY_MESAJI = "Anladıklarım aşağıda. Lütfen kontrol edin, gerekirse düzeltin.";
const MANUEL_MESAJI =
  "Mesajınızı şu an otomatik okuyamadım. Bilgileri aşağıdaki forma girerek devam edebilirsiniz.";

// AI yanıtı tek parça gelir; bekleme süresince aşama aşama geri bildirim verilir.
const OKUMA_ASAMALARI = [
  { ms: 0, metin: "Mesajınız okunuyor…" },
  { ms: 2_500, metin: "Ürün ve ölçüler çıkarılıyor…" },
  { ms: 6_000, metin: "Biraz uzun sürdü. Olmazsa form açılacak; mesajınız kaybolmaz." },
] as const;

export function AiSohbet({
  katalog,
  cikar,
  onOnay,
}: {
  katalog: AiKatalogu;
  cikar: (metin: string) => Promise<CikarmaSonucu>;
  onOnay: (talep: OnaylananTalep, talepMetni: string | null) => Promise<void> | void;
}) {
  const metinId = useId();
  const sayac = useRef(1);
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([{ id: 0, kim: "asistan", metin: ILK_MESAJ }]);
  const [asama, setAsama] = useState<Asama>("metin");
  const [taslak, setTaslak] = useState<Taslak>(bosTaslak);
  const [metin, setMetin] = useState("");
  const [cevap, setCevap] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const [gonderimHatasi, setGonderimHatasi] = useState(false);
  const [talepMetni, setTalepMetni] = useState<string | null>(null);
  const [okumaAsamasi, setOkumaAsamasi] = useState(0);

  const soru = asama === "soru" ? eksikAlan(taslak) : null;
  const okunuyor = bekliyor && asama === "metin";

  useEffect(() => {
    if (!okunuyor) return;
    const zamanlayicilar = OKUMA_ASAMALARI.slice(1).map((a, i) =>
      setTimeout(() => setOkumaAsamasi(i + 1), a.ms),
    );
    return () => zamanlayicilar.forEach(clearTimeout);
  }, [okunuyor]);

  function ekle(...yeni: Omit<Mesaj, "id">[]) {
    setMesajlar((eski) => [...eski, ...yeni.map((m) => ({ ...m, id: sayac.current++ }))]);
  }

  function ilerle(yeniTaslak: Taslak) {
    setTaslak(yeniTaslak);
    const alan = eksikAlan(yeniTaslak);
    if (alan) {
      setAsama("soru");
      ekle({ kim: "asistan", metin: SORULAR[alan] });
    } else {
      setAsama("onay");
      ekle({ kim: "asistan", metin: ONAY_MESAJI });
    }
  }

  function manueleGec() {
    setAsama("manuel");
    ekle({ kim: "asistan", metin: MANUEL_MESAJI });
  }

  async function metniGonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    const temiz = metin.trim();
    if (temiz.length < 3 || bekliyor) return;
    ekle({ kim: "musteri", metin: temiz });
    setTalepMetni(temiz);
    setOkumaAsamasi(0);
    setBekliyor(true);
    // AI beklenirken formun kodu iner; sonuç ne olursa olsun sıradaki adım formdur.
    void import("./talep-formu");
    try {
      const sonuc = await cikar(temiz);
      if (sonuc.durum === "tamam") ilerle(sonuc.taslak);
      else manueleGec();
    } catch {
      manueleGec();
    } finally {
      setBekliyor(false);
    }
  }

  function cevabiGonder(yanit: string) {
    if (!soru) return;
    ekle({ kim: "musteri", metin: yanit });
    const sonuc = cevabiIsle(taslak, soru, yanit, katalog);
    setCevap("");
    if (sonuc.ok) ilerle(sonuc.taslak);
    else ekle({ kim: "asistan", metin: sonuc.mesaj });
  }

  async function onayla(talep: OnaylananTalep) {
    setBekliyor(true);
    setGonderimHatasi(false);
    try {
      await onOnay(talep, talepMetni);
    } catch {
      setGonderimHatasi(true);
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ol aria-live="polite" aria-label="Sohbet" className="flex flex-col gap-3">
        {mesajlar.map((m) => (
          <li
            key={m.id}
            className={cn(
              "max-w-[85%] rounded-lg px-4 py-2 whitespace-pre-line",
              m.kim === "asistan" ? "bg-surface self-start" : "bg-primary text-on-primary self-end",
            )}
          >
            <span className="sr-only">{m.kim === "asistan" ? "Asistan: " : "Siz: "}</span>
            {m.metin}
          </li>
        ))}
        {okunuyor && (
          <li className="bg-surface text-muted self-start rounded-lg px-4 py-2">
            {OKUMA_ASAMALARI[okumaAsamasi]?.metin}
          </li>
        )}
      </ol>

      {asama === "metin" && (
        <form onSubmit={metniGonder} className="flex flex-col gap-3">
          <Field
            id={metinId}
            label="Talebiniz"
            hint={`En fazla ${MAX_TALEP_METNI} karakter. Ad, telefon gibi kişisel bilgi yazmayın.`}
          >
            <textarea
              id={metinId}
              rows={3}
              maxLength={MAX_TALEP_METNI}
              value={metin}
              onChange={(e) => setMetin(e.target.value)}
              className={controlClasses}
            />
          </Field>
          <Button type="submit" loading={bekliyor} disabled={metin.trim().length < 3} fullWidth>
            {bekliyor ? "Okunuyor…" : "Gönder"}
          </Button>
          <Button variant="ghost" onClick={manueleGec} disabled={bekliyor}>
            Formu kendim doldurayım
          </Button>
        </form>
      )}

      {soru === "urunKodu" && (
        <div role="group" aria-label={SORULAR.urunKodu} className="flex flex-wrap gap-2">
          {katalog.urunler.map((u) => (
            <Button key={u.kod} variant="secondary" onClick={() => cevabiGonder(u.ad)}>
              {u.ad}
            </Button>
          ))}
        </div>
      )}

      {soru && soru !== "urunKodu" && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (cevap.trim()) cevabiGonder(cevap.trim());
          }}
        >
          <Input
            label="Cevabınız"
            autoFocus
            maxLength={MAX_CEVAP_METNI}
            inputMode={soru === "adet" ? "numeric" : "text"}
            value={cevap}
            onChange={(e) => setCevap(e.target.value)}
          />
          <Button type="submit" disabled={!cevap.trim()} fullWidth>
            Gönder
          </Button>
          <Button variant="ghost" onClick={() => setAsama("onay")}>
            Formda düzenleyeyim
          </Button>
        </form>
      )}

      {(asama === "onay" || asama === "manuel") && (
        <>
          {asama === "manuel" && (
            <Alert tone="warning" title="Otomatik okuma kullanılamadı">
              Bilgileri forma girin; yazdığınız mesaj yukarıda duruyor.
            </Alert>
          )}
          <TalepFormu
            key={asama}
            katalog={katalog}
            taslak={asama === "manuel" ? bosTaslak() : taslak}
            gonderiliyor={bekliyor}
            onOnay={onayla}
          />
          {gonderimHatasi && (
            <Alert tone="danger" title="Gönderilemedi">
              Bağlantı sorunu olabilir. Bilgileriniz korunuyor; tekrar gönderin.
            </Alert>
          )}
        </>
      )}
    </div>
  );
}
