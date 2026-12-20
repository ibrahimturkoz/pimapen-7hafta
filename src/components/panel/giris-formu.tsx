"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { girisYap, type GirisDurumu } from "@/lib/auth/eylemler";

export function GirisFormu({ sonra }: { sonra: string }) {
  const [durum, eylem, bekliyor] = useActionState<GirisDurumu, FormData>(girisYap, {});

  return (
    <form action={eylem} className="flex flex-col gap-4">
      <input type="hidden" name="sonra" value={sonra} />
      {/* Hata sonrası form sıfırlanır; e-posta sunucudan geri gelir, şifre bilerek geri gelmez. */}
      <Input
        key={durum.eposta ?? ""}
        label="E-posta"
        name="eposta"
        type="email"
        autoComplete="username"
        inputMode="email"
        maxLength={254}
        required
        defaultValue={durum.eposta}
        aria-invalid={durum.hata ? true : undefined}
      />
      <Input
        label="Şifre"
        name="sifre"
        type="password"
        autoComplete="current-password"
        maxLength={128}
        required
        aria-invalid={durum.hata ? true : undefined}
      />
      {durum.hata && (
        <Alert tone="danger" title="Giriş yapılamadı">
          {durum.hata}
        </Alert>
      )}
      <Button type="submit" fullWidth loading={bekliyor}>
        {bekliyor ? "Giriş yapılıyor…" : "Giriş yap"}
      </Button>
    </form>
  );
}
