"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { musteriSemasi, type Musteri } from "@/lib/talep/sema";
import { AYDINLATMA_ID } from "./aydinlatma-metni";

export type IletisimDegerleri = { ad: string; telefon: string; eposta: string };
type Alan = keyof IletisimDegerleri;

const HATA_MESAJI: Record<Alan, string> = {
  ad: "Adınızı yalnız harflerle yazın (en az 2 harf; rakam ve bağlantı olmadan).",
  telefon: "Telefonu alan koduyla yazın, örneğin 0532 123 45 67.",
  eposta: "E-posta adresini kontrol edin ya da boş bırakın.",
};

export function IletisimFormu({
  degerler,
  onDegisim,
  gonderiliyor,
  onGonder,
  onGeri,
}: {
  degerler: IletisimDegerleri;
  onDegisim: (degerler: IletisimDegerleri) => void;
  gonderiliyor: boolean;
  onGonder: (musteri: Musteri) => void;
  onGeri: () => void;
}) {
  const [hatalar, setHatalar] = useState<Partial<Record<Alan, string>>>({});

  function gonder(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    const form = olay.currentTarget;
    const sonuc = musteriSemasi.safeParse(degerler);
    if (!sonuc.success) {
      const yeni: Partial<Record<Alan, string>> = {};
      for (const sorun of sonuc.error.issues) {
        const alan = sorun.path[0] as Alan;
        if (alan in HATA_MESAJI) yeni[alan] ??= HATA_MESAJI[alan];
      }
      setHatalar(yeni);
      // Hata yalnız görsel kalmasın: ekran okuyucu ilk hatalı alanı ve mesajını okur.
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
      );
      return;
    }
    setHatalar({});
    onGonder(sonuc.data);
  }

  const alan = (ad: Alan) => ({
    value: degerler[ad],
    onChange: (e: { target: { value: string } }) =>
      onDegisim({ ...degerler, [ad]: e.target.value }),
    error: hatalar[ad],
  });

  return (
    <form onSubmit={gonder} noValidate className="flex flex-col gap-4">
      <Input
        label="Adınız soyadınız"
        required
        autoComplete="name"
        maxLength={100}
        {...alan("ad")}
      />
      <Input
        label="Telefon"
        required
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        maxLength={20}
        hint="Atölye teklif için sizi bu numaradan arar."
        {...alan("telefon")}
      />
      <Input
        label="E-posta (isteğe bağlı)"
        type="email"
        autoComplete="email"
        maxLength={254}
        {...alan("eposta")}
      />
      <p className="text-muted text-sm">
        Göndererek bilgilerinizin teklif için işlenmesine ilişkin{" "}
        <a href={`#${AYDINLATMA_ID}`}>aydınlatma metnini</a> okuduğunuzu belirtmiş olursunuz.
      </p>
      <Button type="submit" loading={gonderiliyor} fullWidth>
        {gonderiliyor ? "Fiyat hesaplanıyor…" : "Teklifi al"}
      </Button>
      <Button variant="ghost" onClick={onGeri} disabled={gonderiliyor}>
        Ürün ve ölçüleri düzenle
      </Button>
    </form>
  );
}
