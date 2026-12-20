import { Badge, type Tone } from "@/components/ui/badge";
import {
  SIPARIS_DURUM_ETIKETI,
  TEKLIF_DURUM_ETIKETI,
  type SiparisDurumu,
  type TeklifDurumu,
} from "@/lib/durumlar";

// Renk tek başına anlam taşımaz: her rozet durumu metniyle de söyler.
export const TEKLIF_DURUM_TONU: Record<TeklifDurumu, Tone> = {
  taslak: "neutral",
  gonderildi: "info",
  onaylandi: "success",
  reddedildi: "danger",
  suresi_doldu: "warning",
};

export const SIPARIS_DURUM_TONU: Record<SiparisDurumu, Tone> = {
  alindi: "info",
  uretimde: "info",
  hazir: "success",
  teslim_edildi: "success",
  iptal: "danger",
};

const MUSTERI_TEKLIF_ETIKETI: Partial<Record<TeklifDurumu, string>> = {
  gonderildi: "Onayınızı bekliyor",
};

export function TeklifDurumRozeti({ durum }: { durum: TeklifDurumu }) {
  return (
    <Badge tone={TEKLIF_DURUM_TONU[durum]}>
      {MUSTERI_TEKLIF_ETIKETI[durum] ?? TEKLIF_DURUM_ETIKETI[durum]}
    </Badge>
  );
}

export function SiparisDurumRozeti({ durum }: { durum: SiparisDurumu }) {
  return <Badge tone={SIPARIS_DURUM_TONU[durum]}>{SIPARIS_DURUM_ETIKETI[durum]}</Badge>;
}
