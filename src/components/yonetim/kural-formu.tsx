"use client";

import "@/lib/zod-istemci";
import { useActionState, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FIYAT_HESAP_TURLERI, type FiyatHesapTuru } from "@/lib/pricing";
import { kuralKaydet } from "@/lib/yonetim/eylemler";
import { HESAP_TURU_ACIKLAMASI, type FormDurumu } from "@/lib/yonetim/sema";
import { FormMesaji } from "./form-mesaji";

export type KuralFormDegerleri = {
  ad: string;
  hesapTuru: string;
  birimFiyat: string;
  zorunlu: string;
};

const BOS: KuralFormDegerleri = { ad: "", hesapTuru: "", birimFiyat: "", zorunlu: "" };

const BIRIM: Record<FiyatHesapTuru, string> = {
  m2: "₺ / m²",
  metre: "₺ / metre",
  adet: "₺ / adet",
  sabit: "₺",
};

const SECENEKLER = FIYAT_HESAP_TURLERI.map((t) => ({ value: t, label: HESAP_TURU_ACIKLAMASI[t] }));

const hesapTuruMu = (t: string): t is FiyatHesapTuru =>
  (FIYAT_HESAP_TURLERI as readonly string[]).includes(t);

export function KuralFormu({
  urunId,
  kuralId,
  baslangic = BOS,
  birincil = false,
}: {
  urunId: string;
  kuralId?: string;
  baslangic?: KuralFormDegerleri;
  birincil?: boolean;
}) {
  const [durum, eylem, bekliyor] = useActionState<FormDurumu, FormData>(kuralKaydet, {});
  const d = { ...baslangic, ...durum.degerler };
  const h = durum.alanHatalari ?? {};
  const [tur, setTur] = useState(d.hesapTuru);
  const zorunluId = useId();

  return (
    <form key={JSON.stringify(d)} action={eylem} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="urunId" value={urunId} />
      {kuralId && <input type="hidden" name="kuralId" value={kuralId} />}
      <Input
        label="Kural adı"
        name="ad"
        hint="Teklifte ve PDF'te bu adla görünür. Örnek: Antrasit renk farkı"
        maxLength={80}
        required
        defaultValue={d.ad}
        error={h.ad}
      />
      <Select
        label="Fiyat neye göre hesaplanır?"
        name="hesapTuru"
        options={SECENEKLER}
        placeholder="Seçin"
        required
        defaultValue={d.hesapTuru || undefined}
        onChange={(e) => setTur(e.target.value)}
        error={h.hesapTuru}
      />
      <Input
        label={`Birim fiyat (${hesapTuruMu(tur) ? BIRIM[tur] : "₺"})`}
        name="birimFiyat"
        inputMode="decimal"
        autoComplete="off"
        maxLength={20}
        required
        hint="TL olarak yazın. Örnek: 1.250,50. Gönderilmiş teklifler eski fiyatla kalır."
        defaultValue={d.birimFiyat}
        error={h.birimFiyat}
      />
      <label htmlFor={zorunluId} className="min-h-touch flex cursor-pointer items-start gap-3 py-2">
        <input
          id={zorunluId}
          type="checkbox"
          name="zorunlu"
          value="evet"
          defaultChecked={d.zorunlu === "evet"}
          className="accent-primary mt-0.5 size-6 shrink-0"
        />
        <span>
          <span className="font-semibold">Her teklife eklensin (zorunlu)</span>
          <span className="text-muted block text-sm">
            İşaretli değilse müşteri bunu seçenek olarak seçer. Ürünün müşteriye görünmesi için en
            az bir zorunlu kural gerekir.
          </span>
        </span>
      </label>
      <FormMesaji durum={durum} baslik="Fiyat kuralı kaydedilemedi" />
      <div>
        <Button type="submit" variant={birincil ? "primary" : "secondary"} loading={bekliyor}>
          {bekliyor ? "Kaydediliyor…" : kuralId ? "Kuralı kaydet" : "Fiyat kuralı ekle"}
        </Button>
      </div>
    </form>
  );
}
