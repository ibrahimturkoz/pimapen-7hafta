import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>Sayfa bulunamadı</h1>
      <p>Aradığınız sayfa taşınmış ya da hiç var olmamış olabilir. Adresi kontrol edin.</p>
      <Link href="/">Ana sayfaya dön</Link>
    </main>
  );
}
