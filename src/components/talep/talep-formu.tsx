"use client";

import { useId, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AiKatalogu } from "@/lib/ai/katalog";
import { onaylananTalepSemasi, type OnaylananTalep, type Taslak } from "@/lib/ai/sohbet";
import { MAX_ADET, MAX_OLCU_MM } from "@/lib/pricing/sinirlar";

type Alan = "urunKodu" | "genislikMm" | "yukseklikMm" | "adet" | "secenekler";

const HATA_MESAJI: Record<Alan, string> = {
  urunKodu: "Listeden bir ürün seçin.",
  genislikMm: `Genişliği 1 ile ${MAX_OLCU_MM.toLocaleString("tr-TR")} mm arasında tam sayı olarak yazın.`,
  yukseklikMm: `Yüksekliği 1 ile ${MAX_OLCU_MM.toLocaleString("tr-TR")} mm arasında tam sayı olarak yazın.`,
  adet: `Adet 1 ile ${MAX_ADET.toLocaleString("tr-TR")} arasında tam sayı olmalı.`,
  secenekler: "Seçenek miktarlarını 0 ile 100 arasında tam sayı olarak yazın.",
};

const metin = (deger: number | null) => (deger === null ? "" : String(deger));
const sayi = (deger: string) => (deger.trim() === "" ? undefined : Number(deger));

// Çıkarılan bilgileri müşteri onaylar ya da düzeltir. AI başarısız olursa boş açılır (manuel yedek).
export function TalepFormu({
  katalog,
  taslak,
  gonderiliyor,
  onOnay,
}: {
  katalog: AiKatalogu;
  taslak: Taslak;
  gonderiliyor: boolean;
  onOnay: (talep: OnaylananTalep) => void;
}) {
  const baslikId = useId();
  const [urunKodu, setUrunKodu] = useState(taslak.urunKodu ?? "");
  const [genislik, setGenislik] = useState(metin(taslak.genislikMm));
  const [yukseklik, setYukseklik] = useState(metin(taslak.yukseklikMm));
  const [adet, setAdet] = useState(metin(taslak.adet ?? 1));
  const [secenekler, setSecenekler] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      Object.entries(taslak.secenekler).map(([kod, d]) => [kod, d === true ? "1" : String(d)]),
    ),
  );
  const [hatalar, setHatalar] = useState<Partial<Record<Alan, string>>>({});

  const urun = katalog.urunler.find((u) => u.kod === urunKodu);

  function urunuDegistir(kod: string) {
    setUrunKodu(kod);
    setSecenekler({});
  }

  function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    const form = olay.currentTarget;
    const secilenler = Object.fromEntries(
      Object.entries(secenekler)
        .filter(([kod, d]) => urun?.secenekler.some((s) => s.kod === kod) && d !== "0" && d !== "")
        .map(([kod, d]) => {
          const miktarli = urun?.secenekler.find((s) => s.kod === kod)?.miktarli;
          return [kod, miktarli ? Number(d) : true];
        }),
    );
    const sonuc = onaylananTalepSemasi.safeParse({
      urunKodu: urunKodu || undefined,
      genislikMm: sayi(genislik),
      yukseklikMm: sayi(yukseklik),
      adet: sayi(adet),
      secenekler: secilenler,
    });
    if (!sonuc.success) {
      const yeni: Partial<Record<Alan, string>> = {};
      for (const sorun of sonuc.error.issues) {
        const alan = sorun.path[0] as Alan;
        if (alan in HATA_MESAJI) yeni[alan] ??= HATA_MESAJI[alan];
      }
      setHatalar(yeni);
      // Hata yalnız görsel kalmasın: ekran okuyucu ilk hatalı alanı ve mesajını okur.
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    setHatalar({});
    onOnay(sonuc.data);
  }

  return (
    <form
      onSubmit={gonder}
      noValidate
      aria-labelledby={baslikId}
      className="border-border flex flex-col gap-4 rounded-lg border p-4"
    >
      <h3 id={baslikId}>Bilgileri kontrol edin</h3>
      <Select
        label="Ürün"
        required
        placeholder="Seçin"
        value={urunKodu}
        onChange={(e) => urunuDegistir(e.target.value)}
        options={katalog.urunler.map((u) => ({ value: u.kod, label: u.ad }))}
        error={hatalar.urunKodu}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Genişlik (mm)"
          required
          inputMode="numeric"
          hint="120 cm = 1200 mm"
          value={genislik}
          onChange={(e) => setGenislik(e.target.value)}
          error={hatalar.genislikMm}
        />
        <Input
          label="Yükseklik (mm)"
          required
          inputMode="numeric"
          hint="150 cm = 1500 mm"
          value={yukseklik}
          onChange={(e) => setYukseklik(e.target.value)}
          error={hatalar.yukseklikMm}
        />
      </div>
      <Input
        label="Adet"
        required
        inputMode="numeric"
        value={adet}
        onChange={(e) => setAdet(e.target.value)}
        error={hatalar.adet}
      />
      {urun && urun.secenekler.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">Seçenekler</legend>
          {urun.secenekler.map((s) =>
            s.miktarli ? (
              <Input
                key={s.kod}
                label={`${s.ad}: ürün başına adet`}
                inputMode="numeric"
                value={secenekler[s.kod] ?? "0"}
                onChange={(e) => setSecenekler({ ...secenekler, [s.kod]: e.target.value })}
              />
            ) : (
              <label key={s.kod} className="min-h-touch flex items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={(secenekler[s.kod] ?? "0") !== "0"}
                  onChange={(e) =>
                    setSecenekler({ ...secenekler, [s.kod]: e.target.checked ? "1" : "0" })
                  }
                />
                {s.ad}
              </label>
            ),
          )}
          {hatalar.secenekler && (
            <p className="text-danger text-sm font-semibold">{hatalar.secenekler}</p>
          )}
        </fieldset>
      )}
      {Object.keys(hatalar).length > 0 && (
        <Alert tone="danger" title="Bazı bilgiler eksik ya da hatalı">
          İşaretli alanları düzeltip tekrar gönderin.
        </Alert>
      )}
      <Button type="submit" loading={gonderiliyor} fullWidth>
        {gonderiliyor ? "Gönderiliyor…" : "Bilgiler doğru, devam et"}
      </Button>
    </form>
  );
}
