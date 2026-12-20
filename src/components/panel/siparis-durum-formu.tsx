"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SIPARIS_DURUM_ETIKETI, sonDurumMu, type SiparisDurumu } from "@/lib/durumlar";
import { siparisDurumunuGuncelle, type DurumGuncellemeSonucu } from "@/lib/panel/eylemler";

const EYLEM_ADI: Record<SiparisDurumu, string> = {
  alindi: "Alındı olarak işaretle",
  uretimde: "Üretime al",
  hazir: "Teslime hazır olarak işaretle",
  teslim_edildi: "Teslim edildi olarak işaretle",
  iptal: "Siparişi iptal et",
};

const ONAY_METNI: Partial<Record<SiparisDurumu, string>> = {
  teslim_edildi: "Sipariş teslim edildi olarak kapanır; durumu bir daha değiştirilemez.",
  iptal: "Sipariş iptal edilir; bu işlem geri alınamaz. Müşteri takip sayfasında iptali görür.",
};

export function SiparisDurumFormu({
  siparisId,
  durum,
  sonrakiDurumlar,
}: {
  siparisId: string;
  durum: SiparisDurumu;
  sonrakiDurumlar: readonly SiparisDurumu[];
}) {
  const [sonuc, eylem, bekliyor] = useActionState<DurumGuncellemeSonucu, FormData>(
    siparisDurumunuGuncelle,
    {},
  );
  const [onayBekleyen, setOnayBekleyen] = useState<SiparisDurumu | null>(null);
  const onayId = useId();
  const onayKutusu = useRef<HTMLInputElement>(null);
  const bekleyen = onayBekleyen && sonrakiDurumlar.includes(onayBekleyen) ? onayBekleyen : null;

  // Onay adımı açılınca tıklanan düğme kaybolur; odak onay kutusuna taşınır.
  useEffect(() => {
    if (bekleyen) onayKutusu.current?.focus();
  }, [bekleyen]);

  const mesajlar = (
    <>
      {sonuc.tamam && <Alert tone="success">{sonuc.tamam}</Alert>}
      {sonuc.hata && (
        <Alert tone="danger" title="Durum değiştirilemedi">
          {sonuc.hata}
        </Alert>
      )}
    </>
  );

  if (sonrakiDurumlar.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {mesajlar}
        <p className="text-muted">Bu sipariş kapandı; durumu artık değiştirilemez.</p>
      </div>
    );
  }

  return (
    <form action={eylem} className="flex flex-col gap-4">
      <input type="hidden" name="siparisId" value={siparisId} />
      <input type="hidden" name="onceki" value={durum} />

      {bekleyen ? (
        <div className="border-border-strong flex flex-col gap-3 rounded-lg border p-4">
          <input type="hidden" name="yeni" value={bekleyen} />
          <p className="font-semibold">{EYLEM_ADI[bekleyen]}?</p>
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
            <span>{ONAY_METNI[bekleyen]} Anladım, devam et.</span>
          </label>
          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              variant={bekleyen === "iptal" ? "danger" : "primary"}
              loading={bekliyor}
            >
              {bekliyor ? "Kaydediliyor…" : EYLEM_ADI[bekleyen]}
            </Button>
            <Button variant="secondary" onClick={() => setOnayBekleyen(null)} disabled={bekliyor}>
              Vazgeç
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {sonrakiDurumlar.map((yeni) =>
            sonDurumMu(yeni) ? (
              <Button
                key={yeni}
                variant={yeni === "iptal" ? "secondary" : "primary"}
                onClick={() => setOnayBekleyen(yeni)}
                disabled={bekliyor}
              >
                {EYLEM_ADI[yeni]}
              </Button>
            ) : (
              <Button key={yeni} type="submit" name="yeni" value={yeni} loading={bekliyor}>
                {bekliyor ? "Kaydediliyor…" : EYLEM_ADI[yeni]}
              </Button>
            ),
          )}
        </div>
      )}

      {mesajlar}
      <p className="text-muted text-sm">
        Şu anki durum: {SIPARIS_DURUM_ETIKETI[durum]}. Değişiklik müşterinin takip sayfasına hemen
        yansır.
      </p>
    </form>
  );
}
