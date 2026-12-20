import type { Metadata } from "next";
import Link from "next/link";
import { UrunFormu } from "@/components/yonetim/urun-formu";
import { Alert } from "@/components/ui/alert";
import { panelOturumu } from "@/lib/auth/sunucu";

export const metadata: Metadata = { title: "Yeni ürün" };

export default async function YeniUrunSayfasi() {
  const oturum = await panelOturumu();
  if (!oturum) return null;

  return (
    <>
      <div>
        <Link href="/panel/urunler" className="min-h-touch inline-flex items-center">
          ← Ürünler
        </Link>
      </div>
      <header className="flex flex-col gap-1">
        <h1>Yeni ürün</h1>
        <p className="text-muted">
          Önce ürünü ekleyin; sonraki adımda fiyat kurallarını tanımlarsınız.
        </p>
      </header>
      {oturum.atolye.rol === "sahip" ? (
        <div className="max-w-2xl">
          <UrunFormu />
        </div>
      ) : (
        <Alert tone="info" title="Yalnız atölye sahibi ürün ekleyebilir">
          Yeni ürün için atölye sahibine başvurun.
        </Alert>
      )}
    </>
  );
}
