"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { aktifligiDegistir } from "@/lib/yonetim/eylemler";
import type { FormDurumu } from "@/lib/yonetim/sema";
import { FormMesaji } from "./form-mesaji";

const ONAY_METNI = {
  urun: "Ürün müşteri teklif sayfasından kalkar; yeni teklif alınmaz. Gönderilmiş teklifler ve siparişler değişmez. İstediğinizde yeniden etkinleştirebilirsiniz.",
  kural:
    "Kural yeni tekliflerde kullanılmaz. Gönderilmiş teklifler değişmez. Zorunlu kuralı kalmayan ürün müşteri sayfasında görünmez.",
} as const;

export function AktiflikFormu({
  tur,
  id,
  ad,
  aktif,
}: {
  tur: "urun" | "kural";
  id: string;
  ad: string;
  aktif: boolean;
}) {
  const [durum, eylem, bekliyor] = useActionState<FormDurumu, FormData>(aktifligiDegistir, {});
  const [onayAcik, setOnayAcik] = useState(false);
  const [oncekiAktif, setOncekiAktif] = useState(aktif);
  if (oncekiAktif !== aktif) {
    setOncekiAktif(aktif);
    setOnayAcik(false);
  }
  const onayId = useId();
  const onayKutusu = useRef<HTMLInputElement>(null);
  const onayBekliyor = onayAcik && aktif;

  useEffect(() => {
    if (onayBekliyor) onayKutusu.current?.focus();
  }, [onayBekliyor]);

  return (
    <form action={eylem} className="flex flex-col gap-3">
      <input type="hidden" name="tur" value={tur} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="aktif" value={aktif ? "hayir" : "evet"} />

      {!aktif ? (
        <div>
          <Button type="submit" variant="secondary" loading={bekliyor}>
            {bekliyor ? "Kaydediliyor…" : "Yeniden etkinleştir"}
          </Button>
        </div>
      ) : onayBekliyor ? (
        <div className="border-border-strong flex flex-col gap-3 rounded-lg border p-4">
          <p className="font-semibold">&ldquo;{ad}&rdquo; pasifleştirilsin mi?</p>
          <label
            htmlFor={onayId}
            className="min-h-touch flex cursor-pointer items-start gap-3 py-2"
          >
            <input
              ref={onayKutusu}
              id={onayId}
              type="checkbox"
              name="onay"
              value="evet"
              required
              className="accent-primary mt-0.5 size-6 shrink-0"
            />
            <span>{ONAY_METNI[tur]} Anladım, devam et.</span>
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="danger" loading={bekliyor}>
              {bekliyor ? "Kaydediliyor…" : "Pasifleştir"}
            </Button>
            <Button variant="secondary" onClick={() => setOnayAcik(false)} disabled={bekliyor}>
              Vazgeç
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button variant="secondary" onClick={() => setOnayAcik(true)}>
            Pasifleştir
          </Button>
        </div>
      )}

      <FormMesaji durum={durum} baslik="Değiştirilemedi" />
    </form>
  );
}
