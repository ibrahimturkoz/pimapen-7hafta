import "server-only";
import path from "node:path";
import { Font, renderToBuffer } from "@react-pdf/renderer";
import { PDF_YAZI_TIPI, teklifBelgesi } from "./belge";
import type { TeklifPdfVerisi } from "./tur";

// Yayında dosyalar next.config.ts outputFileTracingIncludes ile pakete eklenir.
const FONT_DIZINI = path.join(process.cwd(), "src", "lib", "pdf", "fontlar");

let fontlarHazir = false;

function fontlariKaydet() {
  if (fontlarHazir) return;
  // Standart PDF yazı tipleri (Helvetica vb.) ğ, ş, İ, ı içermez; Inter gömülür.
  // WOFF2 değil TTF: fontkit WOFF2'den alt küme çıkarırken bozuluyor.
  Font.register({
    family: PDF_YAZI_TIPI,
    fonts: [
      { src: path.join(FONT_DIZINI, "Inter-Regular.ttf"), fontWeight: 400 },
      { src: path.join(FONT_DIZINI, "Inter-SemiBold.ttf"), fontWeight: 600 },
    ],
  });
  // Varsayılan heceleme İngilizce kurallarla Türkçe kelimeleri böler.
  Font.registerHyphenationCallback((kelime) => [kelime]);
  fontlarHazir = true;
}

export async function teklifPdfOlustur(veri: TeklifPdfVerisi): Promise<Uint8Array<ArrayBuffer>> {
  fontlariKaydet();
  return new Uint8Array(await renderToBuffer(teklifBelgesi(veri)));
}
