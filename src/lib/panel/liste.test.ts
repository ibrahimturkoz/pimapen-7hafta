import { describe, expect, it } from "vitest";
import { SIPARIS_DURUMLARI, TEKLIF_DURUMLARI } from "@/lib/durumlar";
import {
  listeAdresi,
  listeFiltresiOku,
  MAX_SAYFA,
  panelOzetiniDonustur,
  SAYFA_BOYUTU,
  sayfaAraligi,
  sayfala,
  siparisDetayiniDonustur,
  siparisSatirlariniDonustur,
  teklifSatirlariniDonustur,
} from "./liste";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("listeFiltresiOku", () => {
  it("geçerli durum ve sayfayı okur", () => {
    expect(listeFiltresiOku({ durum: "onaylandi", sayfa: "3" }, TEKLIF_DURUMLARI)).toEqual({
      durum: "onaylandi",
      sayfa: 3,
    });
  });

  it("boş parametrede tümü ve ilk sayfa", () => {
    expect(listeFiltresiOku({}, SIPARIS_DURUMLARI)).toEqual({ durum: null, sayfa: 1 });
  });

  it("tanınmayan durum ve bozuk sayfa yok sayılır", () => {
    for (const sayfa of ["0", "-1", "1.5", "abc", "", "1e9", String(MAX_SAYFA + 1)]) {
      expect(listeFiltresiOku({ sayfa }, TEKLIF_DURUMLARI).sayfa).toBe(1);
    }
    for (const durum of ["hepsi", "ONAYLANDI", "' or 1=1", "uretimde"]) {
      expect(listeFiltresiOku({ durum }, TEKLIF_DURUMLARI).durum).toBeNull();
    }
  });

  it("tekrarlanan parametrede ilki alınır", () => {
    expect(
      listeFiltresiOku({ durum: ["iptal", "hazir"], sayfa: ["2", "9"] }, SIPARIS_DURUMLARI),
    ).toEqual({ durum: "iptal", sayfa: 2 });
  });
});

describe("sayfalama", () => {
  it("sayfa başına 20 kayıt, sonraki sayfayı anlamak için 1 fazlası istenir", () => {
    expect(SAYFA_BOYUTU).toBe(20);
    expect(sayfaAraligi(1)).toEqual({ ilk: 0, son: 20 });
    expect(sayfaAraligi(3)).toEqual({ ilk: 40, son: 60 });
  });

  it("21 satırdan 20'si gösterilir ve sonraki sayfa vardır", () => {
    const satirlar = Array.from({ length: 21 }, (_, i) => i);
    expect(sayfala(satirlar)).toEqual({ kayitlar: satirlar.slice(0, 20), sonrakiVar: true });
    expect(sayfala(satirlar.slice(0, 20)).sonrakiVar).toBe(false);
    expect(sayfala([])).toEqual({ kayitlar: [], sonrakiVar: false });
  });

  it("adres filtreyi korur, ilk sayfada sayfa yazmaz", () => {
    expect(listeAdresi("/panel", { durum: null, sayfa: 1 })).toBe("/panel");
    expect(listeAdresi("/panel", { durum: "gonderildi", sayfa: 1 })).toBe(
      "/panel?durum=gonderildi",
    );
    expect(listeAdresi("/panel/siparisler", { durum: "hazir", sayfa: 2 })).toBe(
      "/panel/siparisler?durum=hazir&sayfa=2",
    );
  });
});

describe("satır dönüşümleri", () => {
  it("teklif satırı: sipariş nesne, dizi ya da boş gelebilir", () => {
    const ortak = {
      durum: "onaylandi",
      musteri_ad: "Ayşe Kaya",
      toplam_kurus: 2574000,
      created_at: "2026-12-20T10:00:00Z",
    };
    const sonuc = teklifSatirlariniDonustur([
      { ...ortak, id: uuid(1), siparisler: { id: uuid(9) } },
      { ...ortak, id: uuid(2), siparisler: [{ id: uuid(8) }] },
      { ...ortak, id: uuid(3), durum: "gonderildi", siparisler: [] },
      { ...ortak, id: uuid(4), durum: "gonderildi", siparisler: null },
    ]);
    expect(sonuc.map((s) => s.siparisId)).toEqual([uuid(9), uuid(8), null, null]);
    expect(sonuc[0]).toMatchObject({ musteriAd: "Ayşe Kaya", toplamKurus: 2574000 });
  });

  it("bilinmeyen durum ya da ondalıklı tutar reddedilir", () => {
    const satir = {
      id: uuid(1),
      durum: "onaylandi",
      musteri_ad: "A",
      toplam_kurus: 1,
      created_at: "x",
      siparisler: null,
    };
    expect(() => teklifSatirlariniDonustur([{ ...satir, durum: "silindi" }])).toThrow();
    expect(() => teklifSatirlariniDonustur([{ ...satir, toplam_kurus: 1.5 }])).toThrow();
  });

  it("sipariş satırı müşteri adını ve tutarı tekliften alır", () => {
    expect(
      siparisSatirlariniDonustur([
        {
          id: uuid(5),
          durum: "uretimde",
          created_at: "2026-12-20T10:00:00Z",
          teklifler: { musteri_ad: "Mehmet Öz", toplam_kurus: 5800000 },
        },
      ]),
    ).toEqual([
      {
        id: uuid(5),
        durum: "uretimde",
        olusturma: "2026-12-20T10:00:00Z",
        musteriAd: "Mehmet Öz",
        toplamKurus: 5800000,
      },
    ]);
  });

  it("sipariş detayı: geçmiş zamana göre sıralanır, sonraki durumlar geçiş kuralından gelir", () => {
    const detay = siparisDetayiniDonustur({
      id: uuid(5),
      durum: "uretimde",
      created_at: "2026-12-20T10:00:00Z",
      teklifler: {
        musteri_ad: "Mehmet Öz",
        musteri_telefon: "0532 000 00 00",
        toplam_kurus: 5800000,
        teklif_kalemleri: [
          { genislik_mm: 4000, yukseklik_mm: 1850, adet: 1, urun_tipleri: { ad: "Cam balkon" } },
        ],
      },
      durum_gecmisi: [
        { onceki_durum: "alindi", yeni_durum: "uretimde", created_at: "2026-12-21T08:00:00Z" },
        { onceki_durum: null, yeni_durum: "alindi", created_at: "2026-12-20T10:00:00Z" },
      ],
    });
    expect(detay.gecmis.map((g) => g.yeni)).toEqual(["alindi", "uretimde"]);
    expect(detay.sonrakiDurumlar).toEqual(["hazir", "iptal"]);
    expect(detay.kalemler).toEqual([
      { urunAdi: "Cam balkon", genislikMm: 4000, yukseklikMm: 1850, adet: 1 },
    ]);
  });
});

describe("panelOzetiniDonustur", () => {
  it("aktif sipariş üç açık durumun toplamı; bigint metin olarak gelse de sayı olur", () => {
    expect(
      panelOzetiniDonustur({
        bekleyen_teklif: 3,
        bekleyen_tutar_kurus: "7722000",
        siparis_alindi: 2,
        siparis_uretimde: 1,
        siparis_hazir: 0,
      }),
    ).toEqual({
      bekleyenTeklif: 3,
      bekleyenTutarKurus: 7722000,
      aktifSiparis: 3,
      siparisler: { alindi: 2, uretimde: 1, hazir: 0 },
    });
  });

  it("bozuk yanıt reddedilir", () => {
    expect(() => panelOzetiniDonustur({ bekleyen_teklif: -1 })).toThrow();
    expect(() => panelOzetiniDonustur(null)).toThrow();
  });
});
