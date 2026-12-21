import { describe, expect, it, vi } from "vitest";
import { aiKataloguOlustur } from "@/lib/ai/katalog";
import type { FiyatKurali } from "@/lib/pricing";
import type { AtolyeKatalogu } from "./katalog";
import { musteriSemasi } from "./sema";
import { MAX_OKU_GOVDESI } from "./sinirlar";
import { teklifOlustur, type TeklifKaydi } from "./teklif-olustur";

vi.mock("server-only", () => ({}));

const { ayniKaynakMi, hizAnahtari, hizOnegi, istemciIpsi, jsonGovdesiOku } =
  await import("./istek");

// Örnek veri supabase/seed.sql ile aynı.
const kurallar: FiyatKurali[] = [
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
];

const ATOLYE_ID = "00000000-0000-4000-8000-000000000001";
const katalog: AtolyeKatalogu = {
  atolye: { id: ATOLYE_ID, ad: "Yıldız PVC ve Cam Balkon", telefon: null, eposta: null },
  urunler: [
    {
      id: "00000000-0000-4000-8000-000000000101",
      kod: "pvc_pencere",
      ad: "PVC pencere (pimapen)",
      fiyat: {
        urun: {
          minGenislikMm: 400,
          maxGenislikMm: 3000,
          minYukseklikMm: 400,
          maxYukseklikMm: 2400,
        },
        kurallar,
      },
    },
  ],
  aiKatalogu: aiKataloguOlustur([{ kod: "pvc_pencere", ad: "PVC pencere (pimapen)", kurallar }]),
};

const gecerliIstek = {
  atolye: "yildiz-pvc",
  musteri: { ad: "Ayşe Yılmaz", telefon: "0532 123 45 67", eposta: "" },
  talepMetni: "120x150 cm 2 adet açılır kanatlı antrasit pencere",
  talep: {
    urunKodu: "pvc_pencere",
    genislikMm: 1200,
    yukseklikMm: 1500,
    adet: 2,
    secenekler: { acilir_kanat: 1, renk_antrasit: true },
  },
};

function bagimliliklar() {
  const kayitlar: TeklifKaydi[] = [];
  return {
    kayitlar,
    katalogOku: vi.fn(async (slug: string) => (slug === "yildiz-pvc" ? katalog : null)),
    kaydet: vi.fn(async (kayit: TeklifKaydi) => {
      kayitlar.push(kayit);
      return "AbCdEfGhIjKlMnOpQrStUv";
    }),
  };
}

describe("teklifOlustur", () => {
  it("zod → fiyat → kayıt: seed fiyatıyla 25.740,00 ₺", async () => {
    const b = bagimliliklar();
    const sonuc = await teklifOlustur(gecerliIstek, b);
    expect(sonuc.ok).toBe(true);
    if (!sonuc.ok) return;
    expect(sonuc.ozet.toplamKurus).toBe(2_574_000);
    expect(sonuc.ozet.takipKodu).toBe("AbCdEfGhIjKlMnOpQrStUv");
    expect(sonuc.ozet.satirlar.map((s) => s.kod)).toEqual([
      "temel",
      "acilir_kanat",
      "renk_antrasit",
    ]);
    expect(b.kayitlar[0]).toMatchObject({
      atolyeId: ATOLYE_ID,
      urunTipiId: "00000000-0000-4000-8000-000000000101",
      toplamKurus: 2_574_000,
      birimFiyatKurus: 1_287_000,
      musteri: { ad: "Ayşe Yılmaz", telefon: "0532 123 45 67", eposta: undefined },
    });
  });

  it("istemciden gelen fiyat, toplam ve atölye kimliği yok sayılır", async () => {
    const b = bagimliliklar();
    const sonuc = await teklifOlustur(
      {
        ...gecerliIstek,
        atolyeId: "00000000-0000-4000-8000-000000000999",
        toplamKurus: 100,
        talep: { ...gecerliIstek.talep, toplamKurus: 100, birimFiyatKurus: 1 },
      },
      b,
    );
    expect(sonuc.ok && sonuc.ozet.toplamKurus).toBe(2_574_000);
    expect(b.kayitlar[0]?.atolyeId).toBe(ATOLYE_ID);
    expect(b.kayitlar[0]?.toplamKurus).toBe(2_574_000);
  });

  it("bilinmeyen atölye 404, kayıt yok", async () => {
    const b = bagimliliklar();
    const sonuc = await teklifOlustur({ ...gecerliIstek, atolye: "baska-atolye" }, b);
    expect(sonuc).toMatchObject({ ok: false, durum: 404, kod: "ATOLYE_YOK" });
    expect(b.kaydet).not.toHaveBeenCalled();
  });

  it("atölyede olmayan ürün 422", async () => {
    const b = bagimliliklar();
    const sonuc = await teklifOlustur(
      { ...gecerliIstek, talep: { ...gecerliIstek.talep, urunKodu: "cam_balkon" } },
      b,
    );
    expect(sonuc).toMatchObject({ ok: false, durum: 422, kod: "URUN_YOK" });
    expect(b.kaydet).not.toHaveBeenCalled();
  });

  it("ürün aralığı dışı ölçü 422, alan bilgisiyle", async () => {
    const b = bagimliliklar();
    const sonuc = await teklifOlustur(
      { ...gecerliIstek, talep: { ...gecerliIstek.talep, genislikMm: 5000 } },
      b,
    );
    expect(sonuc).toMatchObject({
      ok: false,
      durum: 422,
      kod: "OLCU_ARALIK_DISI",
      alan: "genislikMm",
    });
    expect(b.kaydet).not.toHaveBeenCalled();
  });

  it.each([
    [
      "ad eksik",
      { ...gecerliIstek, musteri: { ...gecerliIstek.musteri, ad: "" } },
      "MUSTERI_GECERSIZ",
    ],
    [
      "telefon kısa",
      { ...gecerliIstek, musteri: { ...gecerliIstek.musteri, telefon: "123" } },
      "MUSTERI_GECERSIZ",
    ],
    [
      "ondalıklı ölçü",
      { ...gecerliIstek, talep: { ...gecerliIstek.talep, genislikMm: 1200.5 } },
      "TALEP_GECERSIZ",
    ],
    ["uzun metin", { ...gecerliIstek, talepMetni: "a".repeat(1001) }, "TALEP_GECERSIZ"],
    ["geçersiz slug", { ...gecerliIstek, atolye: "../admin" }, "TALEP_GECERSIZ"],
    ["dizi", [], "TALEP_GECERSIZ"],
  ])("%s → 400", async (_ad, girdi, kod) => {
    const b = bagimliliklar();
    expect(await teklifOlustur(girdi, b)).toMatchObject({ ok: false, durum: 400, kod });
    expect(b.katalogOku).not.toHaveBeenCalled();
  });
});

describe("musteriSemasi", () => {
  it.each(["0532 123 45 67", "+90 (532) 123-45-67", "05321234567"])("geçerli: %s", (telefon) => {
    expect(musteriSemasi.safeParse({ ad: "Ali", telefon }).success).toBe(true);
  });
  it.each(["123", "0532 abc 45 67", "1".repeat(21)])("geçersiz: %s", (telefon) => {
    expect(musteriSemasi.safeParse({ ad: "Ali", telefon }).success).toBe(false);
  });
  it.each(["Ayşe Yılmaz", "Gülşen İğdeli", "Ali O'Brien", "Mehmet-Ali Öz", "Dr. Ece Su"])(
    "geçerli ad: %s",
    (ad) => {
      expect(musteriSemasi.safeParse({ ad, telefon: "0532 123 45 67" }).success).toBe(true);
    },
  );
  // Ad, atölye adına giden e-postada görünür; bağlantı ve iletişim bilgisi taşıyamaz.
  it.each([
    "Kazandınız https://kotu.example",
    "kotu.example",
    "Ali kotu.example/odul",
    "ali@kotu.example",
    "Ödül için 0850 000 00 00",
    "<b>Ali</b>",
    "-Ali",
  ])("geçersiz ad: %s", (ad) => {
    expect(musteriSemasi.safeParse({ ad, telefon: "0532 123 45 67" }).success).toBe(false);
  });
});

function istek(govde: BodyInit, basliklar: Record<string, string> = {}) {
  return new Request("https://teklifusta.test/api/teklif", {
    method: "POST",
    headers: { "content-type": "application/json", ...basliklar },
    body: govde,
  });
}

describe("jsonGovdesiOku", () => {
  it("geçerli JSON", async () => {
    expect(await jsonGovdesiOku(istek('{"a":1}'), 100)).toEqual({ ok: true, veri: { a: 1 } });
  });
  it("JSON olmayan içerik türü reddedilir", async () => {
    const sonuc = await jsonGovdesiOku(istek("{}", { "content-type": "text/plain" }), 100);
    expect(sonuc).toEqual({ ok: false, neden: "tur" });
  });
  it("beyan edilen boyut sınırı aşarsa okunmaz", async () => {
    const sonuc = await jsonGovdesiOku(istek("{}", { "content-length": "999999" }), 100);
    expect(sonuc).toEqual({ ok: false, neden: "boyut" });
  });
  it("Content-Length olmadan akışta sınır aşılırsa kesilir", async () => {
    const parca = new TextEncoder().encode(`"${"a".repeat(1_000)}"`);
    const akis = new ReadableStream<Uint8Array>({
      start(denetleyici) {
        for (let i = 0; i < 10; i++) denetleyici.enqueue(parca);
        denetleyici.close();
      },
    });
    const r = new Request("https://teklifusta.test/api/teklif/oku", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: akis,
      duplex: "half",
    } as RequestInit);
    expect(await jsonGovdesiOku(r, MAX_OKU_GOVDESI)).toEqual({ ok: false, neden: "boyut" });
  });
  it("bozuk JSON", async () => {
    expect(await jsonGovdesiOku(istek("{a:"), 100)).toEqual({ ok: false, neden: "json" });
  });
});

describe("ayniKaynakMi", () => {
  it("aynı host geçer, başka site reddedilir, Origin yoksa geçer", () => {
    expect(ayniKaynakMi(istek("{}", { origin: "https://teklifusta.test" }))).toBe(true);
    expect(ayniKaynakMi(istek("{}", { origin: "https://kotu.example" }))).toBe(false);
    expect(ayniKaynakMi(istek("{}", { origin: "null" }))).toBe(false);
    expect(ayniKaynakMi(istek("{}"))).toBe(true);
  });
});

describe("IP ve hız anahtarı", () => {
  it("x-forwarded-for ilk adresi alınır, bozuk değer kabul edilmez", () => {
    expect(istemciIpsi(istek("{}", { "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe(
      "203.0.113.7",
    );
    expect(istemciIpsi(istek("{}", { "x-forwarded-for": "<script>" }))).toBe("bilinmiyor");
    expect(istemciIpsi(istek("{}"))).toBe("bilinmiyor");
  });
  it("anahtar IP'yi içermez, kararlıdır, türe ve sırra göre değişir", () => {
    const a = hizAnahtari("teklif", "203.0.113.7", "sir");
    expect(a).not.toContain("203.0.113.7");
    expect(a.length).toBeLessThanOrEqual(100);
    expect(hizAnahtari("teklif", "203.0.113.7", "sir")).toBe(a);
    expect(hizAnahtari("oku", "203.0.113.7", "sir")).not.toBe(a);
    expect(hizAnahtari("teklif", "203.0.113.7", "baska")).not.toBe(a);
  });
  it("IPv6 adresleri /64 bloğu olarak sayılır; IPv4 değişmez", () => {
    const blok = "2001:db8:abcd:12::/64";
    expect(hizOnegi("2001:db8:abcd:12::1")).toBe(blok);
    expect(hizOnegi("2001:0DB8:abcd:0012:ffff:ffff:ffff:ffff")).toBe(blok);
    expect(hizOnegi("2001:db8:abcd:12:1:2:3:4")).toBe(blok);
    expect(hizOnegi("2001:db8:abcd:13::1")).not.toBe(blok);
    expect(hizOnegi("::1")).toBe("0:0:0:0::/64");
    expect(hizOnegi("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(hizOnegi("203.0.113.7")).toBe("203.0.113.7");
    expect(hizOnegi("bilinmiyor")).toBe("bilinmiyor");
  });
});
