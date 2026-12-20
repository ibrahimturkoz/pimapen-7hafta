import { Badge } from "@/components/ui/badge";

export function UrunDurumRozeti({
  aktif,
  musteriyeAcik,
}: {
  aktif: boolean;
  musteriyeAcik: boolean;
}) {
  if (!aktif) return <Badge>Pasif</Badge>;
  if (!musteriyeAcik) return <Badge tone="warning">Zorunlu fiyat yok</Badge>;
  return <Badge tone="success">Müşteriye açık</Badge>;
}
