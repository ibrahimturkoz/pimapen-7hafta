import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AydinlatmaMetni } from "@/components/talep/aydinlatma-metni";
import { TalepAkisi } from "@/components/talep/talep-akisi";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { hizSiniriniTuket } from "@/lib/talep/istek";
import { atolyeKataloguOku } from "@/lib/talep/katalog";

type Props = { params: Promise<{ atolye: string }> };

// Metadata ve sayfa aynı istekte bir kez sayılır.
const sayfaIzni = cache(async () => hizSiniriniTuket(await headers(), "katalog"));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await sayfaIzni())) return { title: "Teklif isteyin" };
  const { atolye } = await params;
  const katalog = await atolyeKataloguOku(atolye);
  return { title: katalog ? `Teklif isteyin: ${katalog.atolye.ad}` : "Atölye bulunamadı" };
}

export default async function TeklifSayfasi({ params }: Props) {
  if (!(await sayfaIzni())) {
    return (
      <ErrorState
        title="Çok fazla deneme yapıldı"
        description="Sayfa kısa sürede çok kez açıldı. 10 dakika sonra sayfayı yenileyin."
      />
    );
  }
  const { atolye } = await params;
  const katalog = await atolyeKataloguOku(atolye);
  if (!katalog) notFound();
  const { ad, telefon, eposta } = katalog.atolye;

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1>Teklif isteyin</h1>
        <p className="text-muted">{ad}: ne yaptırmak istediğinizi yazın, fiyatınızı hemen görün.</p>
      </header>

      {katalog.aiKatalogu ? (
        <TalepAkisi atolye={atolye} atolyeAdi={ad} katalog={katalog.aiKatalogu} />
      ) : (
        <EmptyState
          title="Henüz ürün eklenmemiş"
          description={`${ad} şu an çevrim içi teklif almıyor. Teklif için atölyeyi${telefon ? ` ${telefon} numarasından` : ""} arayın.`}
        />
      )}

      <AydinlatmaMetni atolyeAdi={ad} telefon={telefon} eposta={eposta} />
    </>
  );
}
