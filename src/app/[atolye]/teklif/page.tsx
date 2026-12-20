import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AydinlatmaMetni } from "@/components/talep/aydinlatma-metni";
import { TalepAkisi } from "@/components/talep/talep-akisi";
import { EmptyState } from "@/components/ui/empty-state";
import { atolyeKataloguOku } from "@/lib/talep/katalog";

type Props = { params: Promise<{ atolye: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { atolye } = await params;
  const katalog = await atolyeKataloguOku(atolye);
  return { title: katalog ? `Teklif isteyin: ${katalog.atolye.ad}` : "Atölye bulunamadı" };
}

export default async function TeklifSayfasi({ params }: Props) {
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
