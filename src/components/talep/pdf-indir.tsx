"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, type ButtonVariant } from "@/components/ui/button";

type Durum = "bos" | "hazirlaniyor" | "indirildi";

const DURUM_METNI: Record<Durum, string> = {
  bos: "",
  hazirlaniyor: "PDF hazırlanıyor, birkaç saniye sürebilir.",
  indirildi: "PDF indirildi. Telefonunuzun İndirilenler klasöründe bulabilirsiniz.",
};

function dosyaAdi(baslik: string | null): string {
  return baslik?.match(/filename="([a-z0-9.-]+)"/)?.[1] ?? "teklif.pdf";
}

// PDF sunucuda istek üzerine üretilir; sayfa beklerken kullanılabilir kalır.
export function PdfIndir({
  takipKodu,
  variant = "primary",
}: {
  takipKodu: string;
  variant?: ButtonVariant;
}) {
  const [durum, setDurum] = useState<Durum>("bos");
  const [hata, setHata] = useState<string | null>(null);

  async function indir() {
    setDurum("hazirlaniyor");
    setHata(null);
    try {
      const yanit = await fetch(`/api/teklif/${encodeURIComponent(takipKodu)}/pdf`, {
        cache: "no-store",
      });
      if (!yanit.ok) {
        const veri: unknown = await yanit.json().catch(() => null);
        const mesaj = (veri as { hata?: { mesaj?: string } } | null)?.hata?.mesaj;
        setHata(mesaj ?? "PDF indirilemedi. Birazdan tekrar deneyin.");
        setDurum("bos");
        return;
      }
      const adres = URL.createObjectURL(await yanit.blob());
      const baglanti = document.createElement("a");
      baglanti.href = adres;
      baglanti.download = dosyaAdi(yanit.headers.get("content-disposition"));
      document.body.append(baglanti);
      baglanti.click();
      baglanti.remove();
      setTimeout(() => URL.revokeObjectURL(adres), 10_000);
      setDurum("indirildi");
    } catch {
      setHata("Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.");
      setDurum("bos");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant={variant} fullWidth loading={durum === "hazirlaniyor"} onClick={indir}>
        {durum === "hazirlaniyor" ? "PDF hazırlanıyor…" : "Teklifi PDF olarak indir"}
      </Button>
      <p role="status" className="text-muted min-h-5 text-sm">
        {DURUM_METNI[durum]}
      </p>
      {hata && (
        <Alert tone="danger" title="PDF indirilemedi">
          {hata}
        </Alert>
      )}
    </div>
  );
}
