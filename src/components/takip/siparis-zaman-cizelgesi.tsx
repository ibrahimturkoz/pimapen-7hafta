import { cn } from "@/lib/cn";
import { SIPARIS_DURUM_ETIKETI } from "@/lib/durumlar";
import { zamanMetni, type SiparisAdimi } from "@/lib/talep/takip";

const ASAMA: Record<SiparisAdimi["asama"], { metin: string; isaret: string; nokta: string }> = {
  tamam: { metin: "Tamamlandı", isaret: "✓", nokta: "bg-success-bg text-success-fg border-success-fg" },
  simdi: { metin: "Şu anki aşama", isaret: "●", nokta: "bg-info-bg text-info-fg border-info-fg" },
  sirada: { metin: "Sırada", isaret: "", nokta: "bg-bg text-muted border-border-strong" },
  iptal: { metin: "İptal edildi", isaret: "✕", nokta: "bg-danger-bg text-danger-fg border-danger-fg" },
};

export function SiparisZamanCizelgesi({ adimlar }: { adimlar: SiparisAdimi[] }) {
  return (
    <ol aria-label="Sipariş aşamaları" className="flex flex-col">
      {adimlar.map((adim, i) => {
        const a = ASAMA[adim.asama];
        const son = i === adimlar.length - 1;
        return (
          <li
            key={adim.durum}
            aria-current={adim.asama === "simdi" ? "step" : undefined}
            className="flex gap-3"
          >
            <div className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                  a.nokta,
                )}
              >
                {a.isaret}
              </span>
              {!son && <span aria-hidden="true" className="bg-border w-0.5 flex-1" />}
            </div>
            <div className={cn("flex flex-col pb-5", son && "pb-0")}>
              <span className={cn("font-semibold", adim.asama === "sirada" && "text-muted")}>
                {SIPARIS_DURUM_ETIKETI[adim.durum]}
              </span>
              <span className="text-muted text-sm">
                {a.metin}
                {adim.zaman && (
                  <>
                    {" · "}
                    <time dateTime={adim.zaman}>{zamanMetni(adim.zaman)}</time>
                  </>
                )}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
