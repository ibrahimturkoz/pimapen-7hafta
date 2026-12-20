import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { listeAdresi, type ListeFiltresi } from "@/lib/panel/liste";

// GET formu: JavaScript olmadan da çalışır, filtre adreste kalır ve paylaşılabilir.
export function DurumFiltresi<D extends string>({
  yol,
  secili,
  durumlar,
  etiketler,
}: {
  yol: string;
  secili: D | null;
  durumlar: readonly D[];
  etiketler: Record<D, string>;
}) {
  return (
    <form method="get" action={yol} className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 sm:w-64 sm:flex-none">
        <Select
          label="Durum"
          name="durum"
          defaultValue={secili ?? ""}
          options={[
            { value: "", label: "Tümü" },
            ...durumlar.map((d) => ({ value: d, label: etiketler[d] })),
          ]}
        />
      </div>
      <button type="submit" className={buttonClasses({ variant: "secondary" })}>
        Filtrele
      </button>
    </form>
  );
}

export function Sayfalama({
  yol,
  filtre,
  sonrakiVar,
}: {
  yol: string;
  filtre: ListeFiltresi<string>;
  sonrakiVar: boolean;
}) {
  if (filtre.sayfa === 1 && !sonrakiVar) return null;
  const bag = buttonClasses({ variant: "secondary" });
  return (
    <nav aria-label="Sayfalar" className="flex items-center justify-between gap-3">
      {filtre.sayfa > 1 ? (
        <Link
          href={listeAdresi(yol, { ...filtre, sayfa: filtre.sayfa - 1 })}
          rel="prev"
          className={bag}
        >
          Önceki
        </Link>
      ) : (
        <span />
      )}
      <span className="text-muted text-sm">Sayfa {filtre.sayfa}</span>
      {sonrakiVar ? (
        <Link
          href={listeAdresi(yol, { ...filtre, sayfa: filtre.sayfa + 1 })}
          rel="next"
          className={bag}
        >
          Sonraki
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
