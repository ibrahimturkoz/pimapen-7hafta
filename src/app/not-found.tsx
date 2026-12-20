import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <EmptyState
      title="Sayfa bulunamadı"
      description="Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir. Adresi kontrol edin."
      action={
        <Link href="/" className={buttonClasses()}>
          Ana sayfaya dön
        </Link>
      }
    />
  );
}
