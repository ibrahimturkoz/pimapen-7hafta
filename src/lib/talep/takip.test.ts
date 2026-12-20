import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ONAY_SONUCLARI,
  siparisAdimlari,
  takipGorunumuneDonustur,
  zamanMetni,
  type TakipSatiri,
} from "./takip";

vi.mock("server-only", () => ({}));

const { teklifOnayYaniti } = await import("./onay-yaniti");
type OnayBagimliliklari = import("./onay-yaniti").OnayBagimliliklari;

const KOD = "AbCdEfGhIjKlMnOpQrStUv";
const ADRES = `http://localhost:3000/api/teklif/${KOD}/onay`;

const satir: TakipSatiri = {
  durum: "gonderildi",
  toplam_kurus: 2_574_000,
  gecerlilik_tarihi: "2027-01-04",
  created_at: "2026-12-20T14:30:00.000+00:00",
  atolyeler: {
    ad: "Örnek Pimapen",
    slug: "ornek-pimapen",
    telefon: "0212 000 00 00",
    eposta: null,
  },
  teklif_kalemleri: [
    {
      genislik_mm: 1200,
      yukseklik_mm: 1500,
      adet: 2,
      secenekler: { kanat: 1 },
      birim_fiyat_kurus: 1_287_000,
      tutar_kurus: 2_574_000,
      urun_tipleri: { ad: "PVC pencere", fiyat_kurallari: [{ kod: "kanat", ad: "Açılır kanat" }] },
    },
  ],
  siparisler: null,
};

const BUGUN = new Date("2026-12-21T10:00:00Z");

it("onay sonuçları veritabanı fonksiyonunun dönüşleriyle aynı", () => {
  const sql = readFileSync(
    join(process.cwd(), "supabase", "migrations", "20261220190000_teklif_onay.sql"),
    "utf8",
  );
  const donusler = new Set([...sql.matchAll(/return '([a-z_]+)';/g)].map((m) => m[1]));
  expect(donusler).toEqual(new Set(ONAY_SONUCLARI));
});

describe("takipGorunumuneDonustur", () => {
  it("gönderilmiş ve süresi geçmemiş teklif onaylanabilir", () => {
    const g = takipGorunumuneDonustur(satir, BUGUN);
    expect(g.durum).toBe("gonderildi");
    expect(g.onaylanabilir).toBe(true);
    expect(g.toplamKurus).toBe(2_574_000);
    expect(g.kalemler[0]).toMatchObject({ urunAdi: "PVC pencere", secenekler: ["Açılır kanat"] });
    expect(g.siparis).toBeNull();
    expect(g).not.toHaveProperty("musteriAd");
  });

  it("geçerlilik günü (İstanbul) boyunca onaylanabilir, ertesi gün süresi dolmuş görünür", () => {
    const sonGun = takipGorunumuneDonustur(satir, new Date("2027-01-04T20:59:00Z"));
    expect(sonGun.onaylanabilir).toBe(true);
    const ertesi = takipGorunumuneDonustur(satir, new Date("2027-01-04T21:00:00Z"));
    expect(ertesi.durum).toBe("suresi_doldu");
    expect(ertesi.onaylanabilir).toBe(false);
  });

  it.each(["onaylandi", "reddedildi", "suresi_doldu"] as const)(
    "%s teklif onaylanamaz",
    (durum) => {
      expect(takipGorunumuneDonustur({ ...satir, durum }, BUGUN).onaylanabilir).toBe(false);
    },
  );

  it("sipariş nesne ya da tek elemanlı dizi olarak gelebilir", () => {
    const siparis = {
      durum: "uretimde" as const,
      created_at: "2026-12-21T08:00:00Z",
      durum_gecmisi: [
        { yeni_durum: "uretimde" as const, created_at: "2026-12-22T09:00:00Z" },
        { yeni_durum: "alindi" as const, created_at: "2026-12-21T08:00:00Z" },
      ],
    };
    for (const siparisler of [siparis, [siparis]]) {
      const g = takipGorunumuneDonustur({ ...satir, durum: "onaylandi", siparisler }, BUGUN);
      expect(g.siparis?.durum).toBe("uretimde");
      expect(g.siparis?.adimlar.map((a) => a.asama)).toEqual([
        "tamam",
        "simdi",
        "sirada",
        "sirada",
      ]);
    }
  });

  it("bozuk satırı reddeder", () => {
    expect(() => takipGorunumuneDonustur({ ...satir, durum: "bilinmiyor" }, BUGUN)).toThrow();
    expect(() => takipGorunumuneDonustur({ ...satir, teklif_kalemleri: [] }, BUGUN)).toThrow();
  });
});

describe("siparisAdimlari", () => {
  const gecmis = [
    { durum: "alindi" as const, zaman: "2026-12-21T08:00:00Z" },
    { durum: "uretimde" as const, zaman: "2026-12-22T09:00:00Z" },
    { durum: "hazir" as const, zaman: "2026-12-24T09:00:00Z" },
  ];

  it("geçilen aşamalar tarihli, gelecek aşamalar tarihsiz", () => {
    expect(siparisAdimlari("hazir", gecmis)).toEqual([
      { durum: "alindi", asama: "tamam", zaman: "2026-12-21T08:00:00Z" },
      { durum: "uretimde", asama: "tamam", zaman: "2026-12-22T09:00:00Z" },
      { durum: "hazir", asama: "simdi", zaman: "2026-12-24T09:00:00Z" },
      { durum: "teslim_edildi", asama: "sirada" },
    ]);
  });

  it("teslim edilen sipariş son aşamada tamamlanmış görünür", () => {
    const adimlar = siparisAdimlari("teslim_edildi", gecmis);
    expect(adimlar.every((a) => a.asama === "tamam")).toBe(true);
  });

  it("iptalde yalnız geçilen aşamalar ve iptal gösterilir", () => {
    const adimlar = siparisAdimlari("iptal", [
      ...gecmis.slice(0, 2),
      { durum: "iptal", zaman: "2026-12-23T09:00:00Z" },
    ]);
    expect(adimlar.map((a) => [a.durum, a.asama])).toEqual([
      ["alindi", "tamam"],
      ["uretimde", "tamam"],
      ["iptal", "iptal"],
    ]);
  });

  it("zamanı İstanbul saatiyle yazar", () => {
    expect(zamanMetni("2026-12-20T14:30:00Z")).toBe("20 Aralık 2026 17:30");
  });
});

function onayIstegi({
  govde = JSON.stringify({ onay: true }),
  basliklar = {} as Record<string, string>,
} = {}) {
  return new Request(ADRES, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:3000", ...basliklar },
    body: govde,
  });
}

function bagimliliklar(ek: Partial<OnayBagimliliklari> = {}) {
  return {
    hizSiniri: vi.fn(async () => true),
    onayla: vi.fn<OnayBagimliliklari["onayla"]>(async () => "onaylandi"),
    ...ek,
  } satisfies OnayBagimliliklari;
}

describe("teklifOnayYaniti", () => {
  it("onaylar ve özel başlıklarla 200 döner", async () => {
    const b = bagimliliklar();
    const yanit = await teklifOnayYaniti(onayIstegi(), KOD, b);
    expect(yanit.status).toBe(200);
    expect(await yanit.json()).toEqual({ sonuc: "onaylandi", yeniSiparis: true });
    expect(b.onayla).toHaveBeenCalledWith(KOD);
    expect(yanit.headers.get("cache-control")).toBe("private, no-store");
    expect(yanit.headers.get("x-robots-tag")).toContain("noindex");
  });

  it("yalnız yeni siparişte bildirim başlatır", async () => {
    const siparisAcildi = vi.fn();
    await teklifOnayYaniti(onayIstegi(), KOD, bagimliliklar({ siparisAcildi }));
    expect(siparisAcildi).toHaveBeenCalledExactlyOnceWith(KOD);

    for (const sonuc of ["zaten_onayli", "suresi_doldu", "onaylanamaz", "yok"] as const) {
      await teklifOnayYaniti(
        onayIstegi(),
        KOD,
        bagimliliklar({ onayla: async () => sonuc, siparisAcildi }),
      );
    }
    expect(siparisAcildi).toHaveBeenCalledTimes(1);
  });

  it("bildirim hatası onayı bozmaz", async () => {
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    const yanit = await teklifOnayYaniti(
      onayIstegi(),
      KOD,
      bagimliliklar({
        siparisAcildi: () => {
          throw new Error(`gizli ${KOD}`);
        },
      }),
    );
    expect(yanit.status).toBe(200);
    expect(await yanit.json()).toEqual({ sonuc: "onaylandi", yeniSiparis: true });
    expect(JSON.stringify(hata.mock.calls)).not.toContain(KOD);
    hata.mockRestore();
  });

  it("tekrar onay başarılı görünür ama yeni sipariş açılmadığını bildirir", async () => {
    const yanit = await teklifOnayYaniti(
      onayIstegi(),
      KOD,
      bagimliliklar({ onayla: async () => "zaten_onayli" }),
    );
    expect(yanit.status).toBe(200);
    expect(await yanit.json()).toEqual({ sonuc: "onaylandi", yeniSiparis: false });
  });

  it.each([
    ["suresi_doldu", 409, "SURESI_DOLDU"],
    ["onaylanamaz", 409, "ONAYLANAMAZ"],
    ["yok", 404, "TEKLIF_YOK"],
  ] as const)("%s → %i %s", async (sonuc, durum, kod) => {
    const yanit = await teklifOnayYaniti(
      onayIstegi(),
      KOD,
      bagimliliklar({ onayla: async () => sonuc }),
    );
    expect(yanit.status).toBe(durum);
    expect((await yanit.json()).hata.kod).toBe(kod);
  });

  it.each(["kisa", "a".repeat(65), "x' or 1=1--aaaaaaaaaaaa"])(
    "geçersiz kod (%j) DB'ye gitmeden 404",
    async (kod) => {
      const b = bagimliliklar();
      const yanit = await teklifOnayYaniti(onayIstegi(), kod, b);
      expect(yanit.status).toBe(404);
      expect(b.hizSiniri).not.toHaveBeenCalled();
      expect(b.onayla).not.toHaveBeenCalled();
    },
  );

  it("başka siteden gelen onayı 403 ile reddeder", async () => {
    const b = bagimliliklar();
    const yanit = await teklifOnayYaniti(
      onayIstegi({ basliklar: { origin: "https://kotu.example" } }),
      KOD,
      b,
    );
    expect(yanit.status).toBe(403);
    expect(b.onayla).not.toHaveBeenCalled();
  });

  it("hız sınırında 429 ve Retry-After, onay yapılmaz", async () => {
    const b = bagimliliklar({ hizSiniri: async () => false });
    const yanit = await teklifOnayYaniti(onayIstegi(), KOD, b);
    expect(yanit.status).toBe(429);
    expect(yanit.headers.get("retry-after")).toBe("600");
    expect(b.onayla).not.toHaveBeenCalled();
  });

  it.each([
    ["boş gövde", ""],
    ["onay false", JSON.stringify({ onay: false })],
    ["fazla alan", JSON.stringify({ onay: true, toplamKurus: 1 })],
    ["büyük gövde", JSON.stringify({ onay: true, x: "a".repeat(300) })],
  ])("%s 400 döner, onay yapılmaz", async (_ad, govde) => {
    const b = bagimliliklar();
    const yanit = await teklifOnayYaniti(onayIstegi({ govde }), KOD, b);
    expect(yanit.status).toBe(400);
    expect(b.onayla).not.toHaveBeenCalled();
  });

  it("DB hatasında ayrıntı sızdırmadan 500 döner", async () => {
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    const yanit = await teklifOnayYaniti(
      onayIstegi(),
      KOD,
      bagimliliklar({
        onayla: async () => {
          throw new Error(`gizli ${KOD}`);
        },
      }),
    );
    expect(yanit.status).toBe(500);
    expect(JSON.stringify(await yanit.json())).not.toContain(KOD);
    expect(JSON.stringify(hata.mock.calls)).not.toContain(KOD);
    hata.mockRestore();
  });
});
