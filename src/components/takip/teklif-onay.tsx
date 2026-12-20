"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
// Barrel değil: "@/lib/pricing" zod şemalarını da istemci paketine taşır.
import { kurusMetni } from "@/lib/pricing/etiketler";

type Durum = "bos" | "gonderiliyor" | "onaylandi";

// Onaydan sonra sayfa yenilenince TeklifOnay kalkar ve odak kaybolur. Modül değişkeni aynı sayfa
// içi yenilemede korunur: sonuç bölümü odağı yalnız bu sekmede az önce onay verildiyse alır.
let azOnceOnaylanan: string | null = null;

export function OnaySonucu({ takipKodu, children }: { takipKodu: string; children: ReactNode }) {
  const kap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (azOnceOnaylanan !== takipKodu) return;
    azOnceOnaylanan = null;
    kap.current?.focus();
  }, [takipKodu]);
  return (
    <div ref={kap} tabIndex={-1}>
      {children}
    </div>
  );
}

export function TeklifOnay({ takipKodu, toplamKurus }: { takipKodu: string; toplamKurus: number }) {
  const router = useRouter();
  const kutuId = useId();
  const kutu = useRef<HTMLInputElement>(null);
  const basari = useRef<HTMLDivElement>(null);
  // Durum güncellemesi bir sonraki çizime kadar görünmez; aynı anda ikinci gönderimi bu kilit keser.
  const kilit = useRef(false);
  const [durum, setDurum] = useState<Durum>("bos");
  const [isaretli, setIsaretli] = useState(false);
  const [kutuHatasi, setKutuHatasi] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  async function onayla(olay: FormEvent<HTMLFormElement>) {
    olay.preventDefault();
    if (kilit.current) return;
    if (!isaretli) {
      setKutuHatasi(true);
      kutu.current?.focus();
      return;
    }

    kilit.current = true;
    setDurum("gonderiliyor");
    setHata(null);
    try {
      const yanit = await fetch(`/api/teklif/${encodeURIComponent(takipKodu)}/onay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onay: true }),
        cache: "no-store",
      });
      if (yanit.ok) {
        setDurum("onaylandi");
        azOnceOnaylanan = takipKodu;
        requestAnimationFrame(() => basari.current?.focus());
        router.refresh();
        return;
      }
      const veri: unknown = await yanit.json().catch(() => null);
      const mesaj = (veri as { hata?: { mesaj?: string } } | null)?.hata?.mesaj;
      setHata(mesaj ?? "Onay şu an kaydedilemedi. Birazdan tekrar deneyin.");
      setDurum("bos");
      if (yanit.status === 409) router.refresh();
    } catch {
      setHata(
        "Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin; iki kez onaylamak ikinci sipariş açmaz.",
      );
      setDurum("bos");
    } finally {
      kilit.current = false;
    }
  }

  if (durum === "onaylandi") {
    return (
      <div ref={basari} tabIndex={-1}>
        <Alert tone="success" title="Siparişiniz alındı">
          Teklifi onayladınız. Atölye üretim planını sizinle telefonda paylaşacak; aşamaları bu
          sayfadan izleyebilirsiniz.
        </Alert>
      </div>
    );
  }

  const gonderiliyor = durum === "gonderiliyor";
  return (
    <form onSubmit={onayla} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={kutuId} className="min-h-touch flex cursor-pointer items-start gap-3 py-2">
          <input
            ref={kutu}
            id={kutuId}
            type="checkbox"
            checked={isaretli}
            disabled={gonderiliyor}
            onChange={(e) => {
              setIsaretli(e.target.checked);
              if (e.target.checked) setKutuHatasi(false);
            }}
            aria-invalid={kutuHatasi || undefined}
            aria-describedby={kutuHatasi ? `${kutuId}-hata` : undefined}
            className="accent-primary mt-0.5 size-6 shrink-0"
          />
          <span>
            Ürünleri, ölçüleri ve <strong className="font-semibold">{kurusMetni(toplamKurus)}</strong>{" "}
            toplam tutarı kontrol ettim; bu teklifle sipariş vermek istiyorum.
          </span>
        </label>
        {kutuHatasi && (
          <p id={`${kutuId}-hata`} className="text-danger text-sm font-semibold">
            Onaylamadan önce özeti kontrol edip kutuyu işaretleyin.
          </p>
        )}
      </div>

      <Button type="submit" fullWidth loading={gonderiliyor}>
        {gonderiliyor ? "Siparişiniz oluşturuluyor…" : "Teklifi onayla ve sipariş ver"}
      </Button>
      <p className="text-muted text-sm">
        Onay geri alınamaz. Değişiklik isterseniz onaylamadan önce atölyeyi arayın.
      </p>

      {hata && (
        <Alert tone="danger" title="Onay kaydedilemedi">
          {hata}
        </Alert>
      )}
    </form>
  );
}
