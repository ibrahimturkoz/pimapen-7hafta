import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PanelMenusu } from "@/components/panel/panel-menusu";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { cikisYap } from "@/lib/auth/eylemler";
import { panelOturumu } from "@/lib/auth/sunucu";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · TeklifUsta" },
  robots: { index: false, follow: false, nocache: true },
};

function CikisDugmesi() {
  return (
    <form action={cikisYap}>
      <button type="submit" className={buttonClasses({ variant: "ghost" })}>
        Çıkış yap
      </button>
    </form>
  );
}

// Düzen güvenlik sınırı değildir: her sayfa ve sunucu eylemi yetkiyi ayrıca denetler.
export default async function PanelDuzeni({ children }: { children: ReactNode }) {
  const oturum = await panelOturumu();

  if (!oturum) {
    return (
      <div className="flex flex-col gap-4">
        <h1>Panel</h1>
        <Alert tone="warning" title="Bu hesap bir atölyeye bağlı değil">
          Teklifleri görmek için atölye sahibinden hesabınızı atölyeye eklemesini isteyin. Başka bir
          hesapla girmek için çıkış yapın.
        </Alert>
        <div>
          <CikisDugmesi />
        </div>
      </div>
    );
  }

  return (
    <div data-genis className="flex flex-col gap-6">
      <div className="border-border flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex flex-col">
          <span className="text-muted text-sm">Atölye</span>
          <span className="font-semibold">{oturum.atolye.ad}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PanelMenusu />
          <CikisDugmesi />
        </div>
      </div>
      {children}
    </div>
  );
}
