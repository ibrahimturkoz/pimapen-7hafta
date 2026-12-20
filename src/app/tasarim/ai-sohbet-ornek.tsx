"use client";

import { useState } from "react";
import { AiSohbet } from "@/components/talep/ai-sohbet";
import { Alert } from "@/components/ui/alert";
import type { CikarmaSonucu } from "@/lib/ai/cikar";
import type { AiKatalogu } from "@/lib/ai/katalog";
import type { OnaylananTalep } from "@/lib/ai/sohbet";

const katalog: AiKatalogu = {
  urunler: [
    {
      kod: "pvc_pencere",
      ad: "PVC pencere (pimapen)",
      secenekler: [
        { kod: "acilir_kanat", ad: "Açılır kanat", miktarli: true },
        { kod: "renk_antrasit", ad: "Antrasit renk", miktarli: false },
      ],
    },
    {
      kod: "cam_balkon",
      ad: "Katlanır cam balkon",
      secenekler: [{ kod: "renk_antrasit", ad: "Antrasit profil", miktarli: false }],
    },
  ],
};

// Yalnız tasarım önizlemesi: AI çağrılmaz. "hata" içeren mesaj manuel yedeği gösterir.
async function sahteCikar(metin: string): Promise<CikarmaSonucu> {
  await new Promise((r) => setTimeout(r, 600));
  if (metin.toLocaleLowerCase("tr").includes("hata"))
    return { durum: "manuel", neden: "ai_hatasi" };
  return {
    durum: "tamam",
    taslak: {
      urunKodu: "pvc_pencere",
      genislikMm: 1200,
      yukseklikMm: null,
      adet: null,
      secenekler: { renk_antrasit: true },
    },
  };
}

export function AiSohbetOrnek() {
  const [talep, setTalep] = useState<OnaylananTalep | null>(null);
  return talep ? (
    <Alert tone="success" title="Onaylandı">
      <pre className="text-sm whitespace-pre-wrap">{JSON.stringify(talep, null, 2)}</pre>
    </Alert>
  ) : (
    <AiSohbet katalog={katalog} cikar={sahteCikar} onOnay={setTalep} />
  );
}
