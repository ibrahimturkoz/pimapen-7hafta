import { EmptyState } from "@/components/ui/empty-state";

export default function TeklifBulunamadi() {
  return (
    <EmptyState
      title="Teklif bulunamadı"
      description="Bağlantı hatalı ya da eksik kopyalanmış olabilir. Teklif bağlantısını atölyeden yeniden isteyin."
    />
  );
}
