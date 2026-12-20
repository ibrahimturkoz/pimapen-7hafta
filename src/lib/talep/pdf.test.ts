import { describe, expect, it, vi } from "vitest";
import { teklifPdfYaniti, type PdfBagimliliklari } from "./pdf-yaniti";
import { pdfVerisineDonustur, type TeklifSatiri } from "./teklif-oku";

const KOD = "AbCdEfGhIjKlMnOpQrStUv";

const satir: TeklifSatiri = {
  musteri_ad: "İsmail Şükrü",
  toplam_kurus: 2_574_000,
  gecerlilik_tarihi: "2027-01-04",
  created_at: "2026-12-20T14:30:00.000+00:00",
  atolyeler: { ad: "Örnek Pimapen", slug: "ornek-pimapen", telefon: null, eposta: null },
  teklif_kalemleri: [
    {
      genislik_mm: 1200,
      yukseklik_mm: 1500,
      adet: 2,
      secenekler: { renk_antrasit: true, kanat: 1, kapali: false, sayisiz: 0, cam: 3, yok: true },
      birim_fiyat_kurus: 1_287_000,
      tutar_kurus: 2_574_000,
      urun_tipleri: {
        ad: "PVC pencere",
        fiyat_kurallari: [
          { kod: "renk_antrasit", ad: "Antrasit renk" },
          { kod: "kanat", ad: "Açılır kanat" },
          { kod: "kapali", ad: "Kapalı seçenek" },
          { kod: "sayisiz", ad: "Sıfır seçenek" },
          { kod: "cam", ad: "Isıcam" },
        ],
      },
    },
  ],
};

const SAHTE_PDF = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);

function bagimliliklar(ek: Partial<PdfBagimliliklari> = {}) {
  return {
    hizSiniri: vi.fn(async () => true),
    oku: vi.fn(async () => satir as unknown),
    olustur: vi.fn(async () => SAHTE_PDF),
    ...ek,
  } satisfies PdfBagimliliklari;
}

describe("pdfVerisineDonustur", () => {
  it("toplamı kayıttan alır, yeniden hesaplamaz", () => {
    const veri = pdfVerisineDonustur({ ...satir, toplam_kurus: 2_574_000 });
    expect(veri.toplamKurus).toBe(2_574_000);
    expect(veri.kalemler[0]).toMatchObject({
      urunAdi: "PVC pencere",
      genislikMm: 1200,
      yukseklikMm: 1500,
      adet: 2,
      birimFiyatKurus: 1_287_000,
      tutarKurus: 2_574_000,
    });
  });

  it("seçenekleri adlarıyla yazar; seçilmeyen ve katalogda olmayanı atar", () => {
    const veri = pdfVerisineDonustur(satir);
    expect(veri.kalemler[0]?.secenekler).toEqual(["Açılır kanat", "Antrasit renk", "Isıcam × 3"]);
  });

  it("geçerlilik yoksa teklif gününden 15 gün sonrasını kullanır", () => {
    const veri = pdfVerisineDonustur({
      ...satir,
      gecerlilik_tarihi: null,
      created_at: "2026-12-20T22:10:00Z",
    });
    expect(veri.teklifTarihi).toBe("2026-12-21");
    expect(veri.gecerlilikTarihi).toBe("2027-01-05");
  });

  it("bozuk satırı reddeder", () => {
    expect(() => pdfVerisineDonustur({ ...satir, teklif_kalemleri: [] })).toThrow();
    expect(() =>
      pdfVerisineDonustur({ ...satir, atolyeler: { ...satir.atolyeler, slug: "../x" } }),
    ).toThrow();
  });
});

describe("teklifPdfYaniti", () => {
  it.each([
    "",
    "kisa",
    "a".repeat(65),
    `${"a".repeat(21)}/`,
    "AbCdEfGhIjKlMnOpQrStU%",
    "x' or 1=1--aaaaaaaaaaaa",
  ])("geçersiz kod (%j) veritabanına gitmeden 404 döner", async (kod) => {
    const b = bagimliliklar();
    const yanit = await teklifPdfYaniti(kod, b);
    expect(yanit.status).toBe(404);
    expect(yanit.headers.get("cache-control")).toBe("private, no-store");
    expect(b.oku).not.toHaveBeenCalled();
    expect(b.hizSiniri).not.toHaveBeenCalled();
  });

  it("olmayan kod 404, biçimi bozuk kodla aynı yanıt", async () => {
    const yok = await teklifPdfYaniti(KOD, bagimliliklar({ oku: async () => null }));
    const bozuk = await teklifPdfYaniti("kisa", bagimliliklar());
    expect(yok.status).toBe(404);
    expect(await yok.json()).toEqual(await bozuk.json());
    expect(yok.headers.get("cache-control")).toBe("private, no-store");
  });

  it("geçerli kodla PDF'i özel başlıklar ve anlamlı dosya adıyla döner", async () => {
    const b = bagimliliklar();
    const yanit = await teklifPdfYaniti(KOD, b);
    expect(yanit.status).toBe(200);
    expect(b.oku).toHaveBeenCalledWith(KOD);
    expect(yanit.headers.get("content-type")).toBe("application/pdf");
    expect(yanit.headers.get("cache-control")).toBe("private, no-store");
    expect(yanit.headers.get("x-robots-tag")).toContain("noindex");
    expect(yanit.headers.get("referrer-policy")).toBe("no-referrer");
    expect(yanit.headers.get("content-disposition")).toBe(
      'attachment; filename="teklif-ornek-pimapen-2026-12-20.pdf"',
    );
    expect(new Uint8Array(await yanit.arrayBuffer())).toEqual(SAHTE_PDF);
  });

  it("hız sınırı aşılınca 429 ve Retry-After döner, teklif okunmaz", async () => {
    const b = bagimliliklar({ hizSiniri: async () => false });
    const yanit = await teklifPdfYaniti(KOD, b);
    expect(yanit.status).toBe(429);
    expect(yanit.headers.get("retry-after")).toBe("600");
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("okuma ya da üretim hatasında ayrıntı sızdırmadan 500 döner", async () => {
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    const yanit = await teklifPdfYaniti(
      KOD,
      bagimliliklar({
        olustur: async () => {
          throw new Error(`gizli ${KOD}`);
        },
      }),
    );
    expect(yanit.status).toBe(500);
    expect(JSON.stringify(await yanit.json())).not.toContain(KOD);
    expect(JSON.stringify(hata.mock.calls)).not.toContain(KOD);
    expect(yanit.headers.get("cache-control")).toBe("private, no-store");
    hata.mockRestore();
  });
});
