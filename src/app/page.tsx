import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function HomePage() {
  return (
    <>
      <div className="flex flex-col gap-2">
        <h1>TeklifUsta</h1>
        <p className="text-muted">Ölçüye göre üretim atölyeleri için teklif ve sipariş uygulaması.</p>
      </div>
      <p>
        Müşteri ölçüsünü kendi cümleleriyle yazar, fiyat atölyenin kurallarıyla anında hesaplanır.
        Onaylanan teklif siparişe dönüşür ve müşteri siparişini takip bağlantısından izler.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/yildiz-pvc/teklif" className={buttonClasses()}>
          Örnek atölyeden teklif al
        </Link>
        <Link href="/giris" className={buttonClasses({ variant: "secondary" })}>
          Usta girişi
        </Link>
      </div>
    </>
  );
}
