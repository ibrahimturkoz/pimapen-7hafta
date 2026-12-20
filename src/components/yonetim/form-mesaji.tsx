import { Alert } from "@/components/ui/alert";
import type { FormDurumu } from "@/lib/yonetim/sema";

export function FormMesaji({ durum, baslik }: { durum: FormDurumu; baslik: string }) {
  if (durum.tamam) return <Alert tone="success">{durum.tamam}</Alert>;
  if (durum.hata) {
    return (
      <Alert tone="danger" title={baslik}>
        {durum.hata}
      </Alert>
    );
  }
  return null;
}
