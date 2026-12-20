import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: {
    default: "TeklifUsta",
    template: "%s · TeklifUsta",
  },
  description: "Ölçüye göre üretim atölyeleri için teklif ve sipariş uygulaması.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={inter.variable}>
      {/* Panel sayfaları data-genis işaretiyle geniş ekranda tablo için daha geniş kap kullanır. */}
      <body className="group/govde flex flex-col font-sans">
        <a
          href="#icerik"
          className="bg-primary text-on-primary sr-only min-h-touch rounded-md px-4 py-3 font-semibold focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10"
        >
          İçeriğe geç
        </a>
        <header className="border-border bg-surface border-b">
          <div className="max-w-page group-has-[[data-genis]]/govde:max-w-panel mx-auto flex min-h-14 items-center px-4">
            <Link
              href="/"
              className="text-fg inline-flex min-h-touch items-center font-semibold no-underline"
            >
              TeklifUsta
            </Link>
          </div>
        </header>
        <main
          id="icerik"
          tabIndex={-1}
          className="max-w-page group-has-[[data-genis]]/govde:max-w-panel mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:py-10"
        >
          {children}
        </main>
      </body>
    </html>
  );
}
