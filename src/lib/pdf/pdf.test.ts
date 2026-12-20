import { inflateSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";
import { gunEkle, gunMetni, istanbulGunu, olcuMetni, pdfDosyaAdi, type TeklifPdfVerisi } from ".";
import { teklifPdfOlustur } from "./olustur";

vi.mock("server-only", () => ({}));

const ornekVeri: TeklifPdfVerisi = {
  atolye: {
    ad: "Örnek Pimapen Doğrama",
    slug: "ornek-pimapen",
    telefon: "0212 555 00 00",
    eposta: "iletisim@ornek.com",
  },
  musteriAd: "İsmail Şükrü Ağaoğlu",
  teklifTarihi: "2026-12-20",
  gecerlilikTarihi: "2027-01-04",
  kalemler: [
    {
      urunAdi: "PVC pencere",
      genislikMm: 1200,
      yukseklikMm: 1500,
      adet: 2,
      secenekler: ["Antrasit renk", "Açılır kanat"],
      birimFiyatKurus: 1_287_000,
      tutarKurus: 2_574_000,
    },
  ],
  toplamKurus: 2_574_000,
};

describe("PDF metinleri", () => {
  it("tarihleri tr-TR biçiminde yazar", () => {
    expect(gunMetni("2026-12-20")).toBe("20 Aralık 2026");
    expect(gunMetni("2027-01-04")).toBe("4 Ocak 2027");
    expect(() => gunMetni("20.12.2026")).toThrow(RangeError);
  });

  it("günü İstanbul saatine göre bulur", () => {
    // 21:30 UTC, İstanbul'da ertesi gün 00:30.
    expect(istanbulGunu(new Date("2026-12-20T21:30:00Z"))).toBe("2026-12-21");
    expect(istanbulGunu(new Date("2026-12-20T20:59:00Z"))).toBe("2026-12-20");
  });

  it("geçerlilik için gün ekler, ay ve yıl geçişinde doğru kalır", () => {
    expect(gunEkle("2026-12-20", 15)).toBe("2027-01-04");
    expect(gunEkle("2028-02-20", 15)).toBe("2028-03-06");
  });

  it("ölçüyü ekrandaki gibi yazar", () => {
    expect(olcuMetni({ genislikMm: 1200, yukseklikMm: 1500 })).toBe("1.200 × 1.500 mm");
  });

  it("anlamlı ve güvenli dosya adı üretir", () => {
    expect(pdfDosyaAdi(ornekVeri)).toBe("teklif-ornek-pimapen-2026-12-20.pdf");
  });
});

function pdfIcerigi(pdf: Uint8Array): string {
  const ham = Buffer.from(pdf).toString("latin1");
  // Sıkıştırılmış akışlar açılır; yazı tipi ve sayfa sözlükleri düz metin olarak aranabilir.
  const akislar = [...ham.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)].map((m) => {
    try {
      return inflateSync(Buffer.from(m[1] ?? "", "latin1")).toString("latin1");
    } catch {
      return "";
    }
  });
  return [ham, ...akislar].join("\n");
}

describe("teklifPdfOlustur", () => {
  it("Inter gömülü, Türkçe karakter eşlemeli geçerli bir PDF üretir", async () => {
    const pdf = await teklifPdfOlustur(ornekVeri);
    const metin = pdfIcerigi(pdf);

    expect(Buffer.from(pdf.subarray(0, 5)).toString("latin1")).toBe("%PDF-");
    expect(metin).toMatch(/\/FontName \/[A-Z]{6}\+Inter/);
    expect(metin).toContain("/FontFile2");
    expect(metin).not.toMatch(/\/BaseFont \/Helvetica/);
    // ToUnicode eşlemesi: ğ (011F), ş (015F), İ (0130), ı (0131), ₺ (20BA) metin olarak kopyalanabilir.
    for (const kod of ["011f", "015f", "0130", "0131", "20ba"]) {
      expect(metin.toLowerCase()).toContain(`<${kod}>`);
    }
    expect(metin).toContain("/Lang (tr-TR)");
  }, 20_000);

  it("çok kalemli teklifi sayfalara böler", async () => {
    const kalem = ornekVeri.kalemler[0]!;
    const pdf = await teklifPdfOlustur({
      ...ornekVeri,
      kalemler: Array.from({ length: 40 }, () => kalem),
      toplamKurus: kalem.tutarKurus * 40,
    });
    const sayfalar = pdfIcerigi(pdf).match(/\/Type \/Page\b/g) ?? [];
    expect(sayfalar.length).toBeGreaterThan(1);
  }, 20_000);
});
