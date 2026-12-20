import { EmptyState } from "@/components/ui/empty-state";

export default function AtolyeBulunamadi() {
  return (
    <EmptyState
      title="Atölye bulunamadı"
      description="Bağlantı hatalı ya da eski olabilir. Teklif bağlantısını atölyeden yeniden isteyin."
    />
  );
}
