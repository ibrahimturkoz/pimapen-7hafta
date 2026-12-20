import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  FIYAT_HATA_KODLARI,
  FIYAT_HATA_MESAJI,
  FIYAT_HESAP_TURLERI,
  birimFiyatMetni,
  fiyatHesapla,
  kurusMetni,
  kurusaYuvarla,
  miktarMetni,
  type FiyatKatalogu,
  type FiyatSonucu,
} from ".";

// Örnek veri supabase/seed.sql ile aynı.
const pvcPencere: FiyatKatalogu = {
  urun: { minGenislikMm: 400, maxGenislikMm: 3000, minYukseklikMm: 400, maxYukseklikMm: 2400 },
  kurallar: [
    {
      kod: "temel",
      ad: "Pencere m² fiyatı",
      hesapTuru: "m2",
      birimFiyatKurus: 520000,
      zorunlu: true,
    },
    {
      kod: "acilir_kanat",
      ad: "Açılır kanat (adet başı)",
      hesapTuru: "adet",
      birimFiyatKurus: 180000,
      zorunlu: false,
    },
    {
      kod: "renk_antrasit",
      ad: "Antrasit renk farkı (m²)",
      hesapTuru: "m2",
      birimFiyatKurus: 95000,
      zorunlu: false,
    },
  ],
};

const camBalkon: FiyatKatalogu = {
  urun: { minGenislikMm: 600, maxGenislikMm: 12000, minYukseklikMm: 1000, maxYukseklikMm: 2800 },
  kurallar: [
    {
      kod: "temel",
      ad: "Cam balkon m² fiyatı",
      hesapTuru: "m2",
      birimFiyatKurus: 680000,
      zorunlu: true,
    },
    {
      kod: "montaj",
      ad: "Montaj ve nakliye",
      hesapTuru: "sabit",
      birimFiyatKurus: 250000,
      zorunlu: true,
    },
    {
      kod: "renk_antrasit",
      ad: "Antrasit profil farkı (m²)",
      hesapTuru: "m2",
      birimFiyatKurus: 70000,
      zorunlu: false,
    },
  ],
};

const ustDolap: FiyatKatalogu = {
  urun: { minGenislikMm: 300, maxGenislikMm: 6000, minYukseklikMm: 300, maxYukseklikMm: 1200 },
  kurallar: [
    {
      kod: "temel",
      ad: "Üst dolap metre fiyatı",
      hesapTuru: "metre",
      birimFiyatKurus: 900000,
      zorunlu: true,
    },
    {
      kod: "parlak_kapak",
      ad: "Parlak kapak farkı (adet başı)",
      hesapTuru: "adet",
      birimFiyatKurus: 60000,
      zorunlu: false,
    },
  ],
};

function basarili(sonuc: FiyatSonucu) {
  if (!sonuc.ok) throw new Error(`Beklenmeyen hata: ${sonuc.hata.kod}`);
  return sonuc;
}

function hataKodu(sonuc: FiyatSonucu) {
  if (sonuc.ok) throw new Error("Hata bekleniyordu");
  return sonuc.hata.kod;
}

function ozet(sonuc: FiyatSonucu) {
  return basarili(sonuc).satirlar.map((s) => [s.kod, s.miktar, s.tutarKurus]);
}

describe("üç ürün", () => {
  it("PVC pencere: 1200×1500 mm, 2 adet, 1 açılır kanat, antrasit", () => {
    const sonuc = fiyatHesapla(
      {
        genislikMm: 1200,
        yukseklikMm: 1500,
        adet: 2,
        secenekler: { acilir_kanat: 1, renk_antrasit: true },
      },
      pvcPencere,
    );
    expect(ozet(sonuc)).toEqual([
      ["temel", 3_600_000, 1_872_000],
      ["acilir_kanat", 2, 360_000],
      ["renk_antrasit", 3_600_000, 342_000],
    ]);
    expect(basarili(sonuc).toplamKurus).toBe(2_574_000);
  });

  it("cam balkon: 4350×1850 mm, antrasit; montaj sabit eklenir", () => {
    const sonuc = fiyatHesapla(
      { genislikMm: 4350, yukseklikMm: 1850, adet: 1, secenekler: { renk_antrasit: true } },
      camBalkon,
    );
    expect(ozet(sonuc)).toEqual([
      ["montaj", 1, 250_000],
      ["temel", 8_047_500, 5_472_300],
      ["renk_antrasit", 8_047_500, 563_325],
    ]);
    expect(basarili(sonuc).toplamKurus).toBe(6_285_625);
  });

  it("cam balkon: sabit kalem adetle çarpılmaz", () => {
    const sonuc = fiyatHesapla({ genislikMm: 4350, yukseklikMm: 1850, adet: 3 }, camBalkon);
    expect(ozet(sonuc)).toEqual([
      ["montaj", 1, 250_000],
      ["temel", 24_142_500, 16_416_900],
    ]);
    expect(basarili(sonuc).toplamKurus).toBe(16_666_900);
  });

  it("üst dolap: 2400 mm genişlik metre üzerinden, 4 parlak kapak", () => {
    const sonuc = fiyatHesapla(
      { genislikMm: 2400, yukseklikMm: 700, adet: 1, secenekler: { parlak_kapak: 4 } },
      ustDolap,
    );
    expect(ozet(sonuc)).toEqual([
      ["temel", 2400, 2_160_000],
      ["parlak_kapak", 4, 240_000],
    ]);
    expect(basarili(sonuc).toplamKurus).toBe(2_400_000);
  });

  it("toplam her zaman satırların toplamıdır", () => {
    const sonuc = basarili(
      fiyatHesapla(
        {
          genislikMm: 1001,
          yukseklikMm: 1003,
          adet: 7,
          secenekler: { renk_antrasit: true, acilir_kanat: 3 },
        },
        pvcPencere,
      ),
    );
    expect(sonuc.toplamKurus).toBe(sonuc.satirlar.reduce((t, s) => t + s.tutarKurus, 0));
  });
});

describe("aynı girdi aynı fiyat", () => {
  const talep = {
    genislikMm: 1234,
    yukseklikMm: 987,
    adet: 3,
    secenekler: { renk_antrasit: true, acilir_kanat: 2 },
  };

  it("tekrar hesaplamada sonuç değişmez", () => {
    const ilk = fiyatHesapla(talep, pvcPencere);
    for (let i = 0; i < 100; i++) expect(fiyatHesapla(talep, pvcPencere)).toEqual(ilk);
  });

  it("kural ve seçenek sırası sonucu değiştirmez", () => {
    const karisik = { ...pvcPencere, kurallar: [...pvcPencere.kurallar].reverse() };
    const tersSecenek = { ...talep, secenekler: { acilir_kanat: 2, renk_antrasit: true } };
    expect(fiyatHesapla(tersSecenek, karisik)).toEqual(fiyatHesapla(talep, pvcPencere));
  });

  it("senkron çalışır (Promise dönmez)", () => {
    expect(fiyatHesapla(talep, pvcPencere)).not.toBeInstanceOf(Promise);
  });
});

describe("yuvarlama", () => {
  it("kuruşa yarım yukarı yuvarlar", () => {
    expect(kurusaYuvarla(1n, 2n)).toBe(1n);
    expect(kurusaYuvarla(1n, 3n)).toBe(0n);
    expect(kurusaYuvarla(2n, 3n)).toBe(1n);
    expect(kurusaYuvarla(5n, 1n)).toBe(5n);
    expect(kurusaYuvarla(0n, 7n)).toBe(0n);
  });

  it("negatif pay ve sıfır paydayı reddeder", () => {
    expect(() => kurusaYuvarla(-1n, 2n)).toThrow(RangeError);
    expect(() => kurusaYuvarla(1n, 0n)).toThrow(RangeError);
  });

  it("satır tutarı tam yarımda yukarı, altında aşağı yuvarlanır", () => {
    const katalog: FiyatKatalogu = {
      ...pvcPencere,
      kurallar: [
        { kod: "temel", ad: "Temel", hesapTuru: "m2", birimFiyatKurus: 100000, zorunlu: true },
      ],
    };
    // 1001×505 = 505.505 mm² → 50.550,5 kuruş
    expect(ozet(fiyatHesapla({ genislikMm: 1001, yukseklikMm: 505, adet: 1 }, katalog))).toEqual([
      ["temel", 505_505, 50_551],
    ]);
    // 1001×1002 = 1.003.002 mm² × 5200 ₺ → 521.561,04 kuruş
    expect(
      ozet(fiyatHesapla({ genislikMm: 1001, yukseklikMm: 1002, adet: 1 }, pvcPencere)),
    ).toEqual([["temel", 1_003_002, 521_561]]);
  });
});

describe("sınır testleri", () => {
  const gecerli = { genislikMm: 1200, yukseklikMm: 1500, adet: 1 };

  it.each([
    ["sıfır genişlik", { ...gecerli, genislikMm: 0 }, "genislikMm"],
    ["negatif genişlik", { ...gecerli, genislikMm: -1200 }, "genislikMm"],
    ["sıfır yükseklik", { ...gecerli, yukseklikMm: 0 }, "yukseklikMm"],
    ["negatif yükseklik", { ...gecerli, yukseklikMm: -1 }, "yukseklikMm"],
    ["ondalıklı ölçü", { ...gecerli, genislikMm: 1200.5 }, "genislikMm"],
    ["metin ölçü", { ...gecerli, genislikMm: "1200" }, "genislikMm"],
    ["NaN", { ...gecerli, genislikMm: Number.NaN }, "genislikMm"],
    ["sonsuz", { ...gecerli, yukseklikMm: Number.POSITIVE_INFINITY }, "yukseklikMm"],
    ["20.000 mm üstü", { ...gecerli, genislikMm: 20_001 }, "genislikMm"],
    [
      "güvenli tam sayı üstü",
      { ...gecerli, genislikMm: Number.MAX_SAFE_INTEGER + 2 },
      "genislikMm",
    ],
  ])("%s → OLCU_GECERSIZ", (_ad, talep, alan) => {
    const sonuc = fiyatHesapla(talep, pvcPencere);
    expect(hataKodu(sonuc)).toBe("OLCU_GECERSIZ");
    expect(!sonuc.ok && sonuc.hata.alan).toBe(alan);
  });

  it.each([
    ["sıfır", 0],
    ["negatif", -2],
    ["ondalıklı", 1.5],
    ["1.000 üstü", 1001],
  ])("adet %s → ADET_GECERSIZ", (_ad, adet) => {
    expect(hataKodu(fiyatHesapla({ ...gecerli, adet }, pvcPencere))).toBe("ADET_GECERSIZ");
  });

  it("ürün aralığı dışındaki ölçü → OLCU_ARALIK_DISI", () => {
    expect(hataKodu(fiyatHesapla({ ...gecerli, genislikMm: 399 }, pvcPencere))).toBe(
      "OLCU_ARALIK_DISI",
    );
    expect(hataKodu(fiyatHesapla({ ...gecerli, yukseklikMm: 2401 }, pvcPencere))).toBe(
      "OLCU_ARALIK_DISI",
    );
  });

  it("ürün sınırındaki ölçüler kabul edilir", () => {
    expect(fiyatHesapla({ ...gecerli, genislikMm: 400, yukseklikMm: 400 }, pvcPencere).ok).toBe(
      true,
    );
    expect(fiyatHesapla({ ...gecerli, genislikMm: 3000, yukseklikMm: 2400 }, pvcPencere).ok).toBe(
      true,
    );
  });

  it("bilinmeyen seçenek → BILINMEYEN_SECENEK", () => {
    const talep = { ...gecerli, secenekler: { cift_cam: true } };
    expect(hataKodu(fiyatHesapla(talep, pvcPencere))).toBe("BILINMEYEN_SECENEK");
  });

  it("başka ürünün seçeneği → BILINMEYEN_SECENEK", () => {
    const talep = { ...gecerli, secenekler: { parlak_kapak: 2 } };
    expect(hataKodu(fiyatHesapla(talep, pvcPencere))).toBe("BILINMEYEN_SECENEK");
  });

  it.each([
    ["negatif miktar", { acilir_kanat: -1 }],
    ["ondalıklı miktar", { acilir_kanat: 1.5 }],
    ["100 üstü miktar", { acilir_kanat: 101 }],
    ["metin değer", { renk_antrasit: "evet" }],
    ["geçersiz kod", { "Renk Antrasit": true }],
    ["dizi", [true]],
  ])("%s → SECENEK_GECERSIZ", (_ad, secenekler) => {
    expect(hataKodu(fiyatHesapla({ ...gecerli, secenekler }, pvcPencere))).toBe("SECENEK_GECERSIZ");
  });

  it("çok fazla seçenek → SECENEK_GECERSIZ", () => {
    const secenekler = Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`s${i}x`, true]));
    expect(hataKodu(fiyatHesapla({ ...gecerli, secenekler }, pvcPencere))).toBe("SECENEK_GECERSIZ");
  });

  it("m² seçeneğine miktar verilemez → SECENEK_MIKTARI_GECERSIZ", () => {
    const talep = { ...gecerli, secenekler: { renk_antrasit: 3 } };
    expect(hataKodu(fiyatHesapla(talep, pvcPencere))).toBe("SECENEK_MIKTARI_GECERSIZ");
  });

  it("seçilmeyen (false/0) seçenek dökümde yer almaz", () => {
    const talep = { ...gecerli, secenekler: { renk_antrasit: false, acilir_kanat: 0 } };
    expect(ozet(fiyatHesapla(talep, pvcPencere)).map(([kod]) => kod)).toEqual(["temel"]);
  });

  it("zorunlu kural kapatılamaz", () => {
    const talep = { ...gecerli, secenekler: { temel: false } };
    expect(ozet(fiyatHesapla(talep, pvcPencere)).map(([kod]) => kod)).toEqual(["temel"]);
  });

  it.each([
    ["nesne olmayan talep", null],
    ["dizi talep", []],
    ["metin talep", "1200x1500"],
  ])("%s → TALEP_GECERSIZ", (_ad, talep) => {
    expect(hataKodu(fiyatHesapla(talep, pvcPencere))).toBe("TALEP_GECERSIZ");
  });

  it("aşırı büyük tutar → TUTAR_SINIR_ASIMI", () => {
    const katalog: FiyatKatalogu = {
      urun: { minGenislikMm: 1, maxGenislikMm: 20_000, minYukseklikMm: 1, maxYukseklikMm: 20_000 },
      kurallar: [
        {
          kod: "temel",
          ad: "Temel",
          hesapTuru: "m2",
          birimFiyatKurus: 100_000_000_000,
          zorunlu: true,
        },
      ],
    };
    const talep = { genislikMm: 20_000, yukseklikMm: 20_000, adet: 1000 };
    expect(hataKodu(fiyatHesapla(talep, katalog))).toBe("TUTAR_SINIR_ASIMI");
  });

  it("satırlar tek tek sınırda, toplamı aşınca → TUTAR_SINIR_ASIMI", () => {
    const katalog: FiyatKatalogu = {
      ...ustDolap,
      kurallar: [
        { kod: "a1", ad: "A", hesapTuru: "sabit", birimFiyatKurus: 60_000_000_000, zorunlu: true },
        { kod: "b1", ad: "B", hesapTuru: "sabit", birimFiyatKurus: 60_000_000_000, zorunlu: true },
      ],
    };
    expect(hataKodu(fiyatHesapla({ genislikMm: 1000, yukseklikMm: 500, adet: 1 }, katalog))).toBe(
      "TUTAR_SINIR_ASIMI",
    );
  });

  it("sınırdaki tutar kabul edilir", () => {
    const katalog: FiyatKatalogu = {
      ...ustDolap,
      kurallar: [
        {
          kod: "temel",
          ad: "Temel",
          hesapTuru: "sabit",
          birimFiyatKurus: 100_000_000_000,
          zorunlu: true,
        },
      ],
    };
    const sonuc = fiyatHesapla({ genislikMm: 1000, yukseklikMm: 500, adet: 1000 }, katalog);
    expect(basarili(sonuc).toplamKurus).toBe(100_000_000_000);
  });
});

describe("fiyat kuralı doğrulaması", () => {
  const talep = { genislikMm: 1200, yukseklikMm: 1500, adet: 1 };

  it("zorunlu kural yoksa → ZORUNLU_KURAL_YOK", () => {
    const katalog = { ...pvcPencere, kurallar: pvcPencere.kurallar.filter((k) => !k.zorunlu) };
    expect(hataKodu(fiyatHesapla(talep, katalog))).toBe("ZORUNLU_KURAL_YOK");
  });

  it.each([
    ["negatif birim fiyat", { birimFiyatKurus: -1 }],
    ["ondalıklı birim fiyat", { birimFiyatKurus: 10.5 }],
    ["bilinmeyen hesap türü", { hesapTuru: "kg" }],
  ])("%s → FIYAT_KURALI_GECERSIZ", (_ad, bozuk) => {
    const [ilk, ...kalan] = pvcPencere.kurallar;
    const katalog = { ...pvcPencere, kurallar: [{ ...ilk, ...bozuk }, ...kalan] } as FiyatKatalogu;
    expect(hataKodu(fiyatHesapla(talep, katalog))).toBe("FIYAT_KURALI_GECERSIZ");
  });

  it("tekrarlanan kural kodu → FIYAT_KURALI_GECERSIZ", () => {
    const katalog = { ...pvcPencere, kurallar: [...pvcPencere.kurallar, pvcPencere.kurallar[0]!] };
    expect(hataKodu(fiyatHesapla(talep, katalog))).toBe("FIYAT_KURALI_GECERSIZ");
  });

  it("ters ürün aralığı → FIYAT_KURALI_GECERSIZ", () => {
    const katalog = { ...pvcPencere, urun: { ...pvcPencere.urun, minGenislikMm: 3001 } };
    expect(hataKodu(fiyatHesapla(talep, katalog))).toBe("FIYAT_KURALI_GECERSIZ");
  });
});

describe("güvenlik: istemci/AI fiyatı yok sayılır", () => {
  it("talepteki fiyat alanları sonucu etkilemez", () => {
    const temiz = fiyatHesapla({ genislikMm: 1200, yukseklikMm: 1500, adet: 1 }, pvcPencere);
    const kirli = fiyatHesapla(
      {
        genislikMm: 1200,
        yukseklikMm: 1500,
        adet: 1,
        toplamKurus: 1,
        birimFiyatKurus: 1,
        fiyat: 1,
        indirim: 99,
        kurallar: [{ kod: "temel", hesapTuru: "m2", birimFiyatKurus: 1, zorunlu: true }],
      },
      pvcPencere,
    );
    expect(kirli).toEqual(temiz);
  });

  it("seçenek değeri fiyat taşıyamaz", () => {
    const talep = {
      genislikMm: 1200,
      yukseklikMm: 1500,
      adet: 1,
      secenekler: { acilir_kanat: { birimFiyatKurus: 1 } },
    };
    expect(hataKodu(fiyatHesapla(talep, pvcPencere))).toBe("SECENEK_GECERSIZ");
  });

  it("modül saf: yalnız zod ve kendi dosyalarını içe aktarır", () => {
    const dizin = join(process.cwd(), "src", "lib", "pricing");
    const kaynaklar = readdirSync(dizin).filter(
      (d) => d.endsWith(".ts") && !d.endsWith(".test.ts"),
    );
    for (const dosya of kaynaklar) {
      const icerik = readFileSync(join(dizin, dosya), "utf8");
      const importlar = [...icerik.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1] ?? "");
      for (const yol of importlar) {
        expect(yol === "zod" || yol.startsWith("./"), `${dosya} → ${yol}`).toBe(true);
      }
      expect(icerik).not.toMatch(
        /\bfetch\(|\bawait\b|\basync\b|process\.env|Math\.random|Date\.now|new Date/,
      );
    }
  });
});

describe("hata mesajları", () => {
  it("her hata kodunun Türkçe mesajı var", () => {
    for (const kod of FIYAT_HATA_KODLARI) expect(FIYAT_HATA_MESAJI[kod]).toMatch(/\S{3,}/);
  });

  it("hata sonucu kod ve mesaj taşır", () => {
    const sonuc = fiyatHesapla({ genislikMm: 0, yukseklikMm: 1500, adet: 1 }, pvcPencere);
    expect(sonuc).toEqual({
      ok: false,
      hata: { kod: "OLCU_GECERSIZ", mesaj: FIYAT_HATA_MESAJI.OLCU_GECERSIZ, alan: "genislikMm" },
    });
  });
});

describe("döküm etiketleri (ekran ve PDF ortak)", () => {
  it("kuruşu Türk lirası biçiminde yazar", () => {
    expect(kurusMetni(0)).toBe("0,00 ₺");
    expect(kurusMetni(5)).toBe("0,05 ₺");
    expect(kurusMetni(2_574_000)).toBe("25.740,00 ₺");
    expect(kurusMetni(6_285_625)).toBe("62.856,25 ₺");
    expect(kurusMetni(100_000_000_000)).toBe("1.000.000.000,00 ₺");
  });

  it("miktarı hesap türüne göre yazar", () => {
    expect(miktarMetni({ hesapTuru: "m2", miktar: 3_600_000 })).toBe("3,60 m²");
    expect(miktarMetni({ hesapTuru: "metre", miktar: 2400 })).toBe("2,40 m");
    expect(miktarMetni({ hesapTuru: "adet", miktar: 1200 })).toBe("1.200 adet");
    expect(miktarMetni({ hesapTuru: "sabit", miktar: 1 })).toBe("Sabit");
  });

  it("birim fiyatı birimiyle yazar", () => {
    expect(birimFiyatMetni({ hesapTuru: "m2", birimFiyatKurus: 520000 })).toBe("5.200,00 ₺ / m²");
    expect(birimFiyatMetni({ hesapTuru: "metre", birimFiyatKurus: 900000 })).toBe("9.000,00 ₺ / m");
    expect(birimFiyatMetni({ hesapTuru: "adet", birimFiyatKurus: 60000 })).toBe("600,00 ₺ / adet");
    expect(birimFiyatMetni({ hesapTuru: "sabit", birimFiyatKurus: 250000 })).toBe("2.500,00 ₺");
  });
});

describe("veritabanı uyumu", () => {
  it("hesap türleri fiyat_hesap_turu enum'u ile aynı", () => {
    const dizin = join(process.cwd(), "supabase", "migrations");
    const sql = readdirSync(dizin)
      .filter((d) => d.endsWith(".sql"))
      .map((d) => readFileSync(join(dizin, d), "utf8"))
      .join("\n");
    const govde = sql.match(/create type public\.fiyat_hesap_turu as enum \(([^)]*)\)/i)?.[1] ?? "";
    expect([...govde.matchAll(/'([^']+)'/g)].map((m) => m[1])).toEqual([...FIYAT_HESAP_TURLERI]);
  });
});
