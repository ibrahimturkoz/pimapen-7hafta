import type { Metadata } from "next";
import Link from "next/link";
import { UrunDurumRozeti } from "@/components/yonetim/urun-durumu";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { panelOturumu } from "@/lib/auth/sunucu";
import { MAX_URUN } from "@/lib/yonetim/sema";
import { urunleriListele } from "@/lib/yonetim/sorgular";

export const metadata: Metadata = { title: "Ürünler ve fiyatlar" };

export default async function UrunlerSayfasi() {
  const oturum = await panelOturumu();
  if (!oturum) return null;

  const sahip = oturum.atolye.rol === "sahip";
  const urunler = await urunleriListele(oturum);
  const eklenebilir = sahip && urunler.length < MAX_URUN;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1>Ürünler ve fiyatlar</h1>
          <p className="text-muted">
            Müşteri teklif sayfasında görünen ürünler. Fiyat değişikliği yalnız yeni teklifleri
            etkiler.
          </p>
        </div>
        {eklenebilir && urunler.length > 0 && (
          <Link href="/panel/urunler/yeni" className={buttonClasses()}>
            Yeni ürün ekle
          </Link>
        )}
      </header>

      {!sahip && (
        <Alert tone="info" title="Yalnız görüntüleme">
          Ürün ve fiyatları atölye sahibi değiştirebilir. Değişiklik için sahibe başvurun.
        </Alert>
      )}

      {urunler.length === 0 ? (
        <EmptyState
          title="Henüz ürün yok"
          description="Ürün ekleyip en az bir zorunlu fiyat kuralı tanımladığınızda müşterileriniz teklif sayfanızdan fiyat alabilir."
          action={
            eklenebilir && (
              <Link href="/panel/urunler/yeni" className={buttonClasses()}>
                İlk ürünü ekleyin
              </Link>
            )
          }
        />
      ) : (
        <ul aria-label="Ürünler" className="grid gap-3 md:grid-cols-2">
          {urunler.map((u) => (
            <li key={u.id}>
              <Link
                href={`/panel/urunler/${u.id}`}
                className="border-border text-fg hover:bg-surface flex h-full flex-col gap-2 rounded-lg border p-4 no-underline"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="font-semibold">{u.ad}</span>
                  <UrunDurumRozeti aktif={u.aktif} musteriyeAcik={u.musteriyeAcik} />
                </span>
                <span className="text-muted text-sm">
                  {u.aktifKuralSayisi > 0
                    ? `${u.aktifKuralSayisi} aktif fiyat kuralı`
                    : "Aktif fiyat kuralı yok"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
