"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const BAGLANTILAR = [
  { href: "/panel", ad: "Teklifler", etkin: (yol: string) => yol === "/panel" },
  {
    href: "/panel/siparisler",
    ad: "Siparişler",
    etkin: (yol: string) => yol.startsWith("/panel/siparisler"),
  },
  {
    href: "/panel/urunler",
    ad: "Ürünler",
    etkin: (yol: string) => yol.startsWith("/panel/urunler"),
  },
] as const;

export function PanelMenusu() {
  const yol = usePathname();
  return (
    <nav aria-label="Panel">
      <ul className="flex gap-1">
        {BAGLANTILAR.map((b) => {
          const etkin = b.etkin(yol);
          return (
            <li key={b.href}>
              <Link
                href={b.href}
                aria-current={etkin ? "page" : undefined}
                className={cn(
                  "min-h-touch inline-flex items-center rounded-md px-3 font-semibold no-underline",
                  etkin ? "bg-surface text-fg" : "text-primary hover:bg-surface",
                )}
              >
                {b.ad}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
