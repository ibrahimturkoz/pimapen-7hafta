import Link from "next/link";
import { connection } from "next/server";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default async function NotFound() {
  // Derlemede üretilen 404'ün betikleri nonce taşımaz ve CSP'ye takılır; istek anında üretilir.
  await connection();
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
