import type { Metadata } from "next";
import { GirisFormu } from "@/components/panel/giris-formu";
import { guvenliDonusYolu } from "@/lib/auth/ayar";

export const metadata: Metadata = {
  title: "Usta girişi",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ sonra?: string | string[] }> };

export default async function GirisSayfasi({ searchParams }: Props) {
  const { sonra } = await searchParams;

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1>Usta girişi</h1>
        <p className="text-muted">
          Teklifleri ve siparişleri yönetmek için atölye hesabınızla girin.
        </p>
      </header>
      <GirisFormu sonra={guvenliDonusYolu(Array.isArray(sonra) ? sonra[0] : sonra)} />
      <p className="text-muted text-sm">
        Hesabınız yoksa atölye sahibinden hesap açmasını isteyin. Şifrenizi unuttuysanız atölye
        sahibine başvurun.
      </p>
    </>
  );
}
