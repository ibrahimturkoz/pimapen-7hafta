"use client";

import { useActionState, useId } from "react";
import { Button } from "@/components/ui/button";
import { controlClasses, Field, fieldIds } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { urunKaydet } from "@/lib/yonetim/eylemler";
import type { FormDurumu } from "@/lib/yonetim/sema";
import { FormMesaji } from "./form-mesaji";

export type UrunFormDegerleri = {
  ad: string;
  aciklama: string;
  minGenislikMm: string;
  maxGenislikMm: string;
  minYukseklikMm: string;
  maxYukseklikMm: string;
};

const BOS: UrunFormDegerleri = {
  ad: "",
  aciklama: "",
  minGenislikMm: "",
  maxGenislikMm: "",
  minYukseklikMm: "",
  maxYukseklikMm: "",
};

export function UrunFormu({
  urunId,
  baslangic = BOS,
  birincil = true,
}: {
  urunId?: string;
  baslangic?: UrunFormDegerleri;
  birincil?: boolean;
}) {
  const [durum, eylem, bekliyor] = useActionState<FormDurumu, FormData>(urunKaydet, {});
  const d = { ...baslangic, ...durum.degerler };
  const h = durum.alanHatalari ?? {};
  const aciklamaId = useId();
  const aciklama = fieldIds(
    aciklamaId,
    "Müşteri teklif sayfasında görmez; sizin notunuz.",
    h.aciklama,
  );

  const olcu = (ad: keyof UrunFormDegerleri, etiket: string) => (
    <Input
      label={etiket}
      name={ad}
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={5}
      required
      defaultValue={d[ad]}
      error={h[ad]}
    />
  );

  return (
    // Sunucudan dönen değerlerle yeniden kurulur: hata sonrası yazılanlar kaybolmaz.
    <form key={JSON.stringify(d)} action={eylem} className="flex flex-col gap-4" noValidate>
      {urunId && <input type="hidden" name="urunId" value={urunId} />}
      <Input
        label="Ürün adı"
        name="ad"
        hint="Müşteri bu adı görür. Örnek: PVC pencere"
        maxLength={80}
        required
        defaultValue={d.ad}
        error={h.ad}
      />
      <Field
        id={aciklamaId}
        label="Açıklama"
        hint="Müşteri teklif sayfasında görmez; sizin notunuz."
        error={h.aciklama}
        hintId={aciklama.hintId}
        errorId={aciklama.errorId}
      >
        <textarea
          id={aciklamaId}
          name="aciklama"
          rows={3}
          maxLength={500}
          defaultValue={d.aciklama}
          aria-invalid={h.aciklama ? true : undefined}
          aria-describedby={aciklama.describedBy}
          className={controlClasses}
        />
      </Field>
      <fieldset className="flex flex-col gap-3">
        <legend className="font-semibold">Ölçü sınırları (mm)</legend>
        <p className="text-muted text-sm">
          Müşteri bu aralığın dışında ölçü yazarsa fiyat verilmez. 1 metre = 1000 mm.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          {olcu("minGenislikMm", "En küçük genişlik")}
          {olcu("maxGenislikMm", "En büyük genişlik")}
          {olcu("minYukseklikMm", "En küçük yükseklik")}
          {olcu("maxYukseklikMm", "En büyük yükseklik")}
        </div>
      </fieldset>
      <FormMesaji durum={durum} baslik="Ürün kaydedilemedi" />
      <div>
        <Button type="submit" variant={birincil ? "primary" : "secondary"} loading={bekliyor}>
          {bekliyor ? "Kaydediliyor…" : urunId ? "Ürün bilgilerini kaydet" : "Ürünü ekle"}
        </Button>
      </div>
    </form>
  );
}
