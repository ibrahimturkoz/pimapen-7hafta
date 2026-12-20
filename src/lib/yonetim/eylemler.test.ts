import { beforeEach, describe, expect, it, vi } from "vitest";

const eylemYetkisi = vi.fn();
vi.mock("@/lib/auth/sunucu", () => ({ eylemYetkisi }));
const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));
const redirect = vi.fn((yol: string) => {
  throw new Error(`YONLENDIR:${yol}`);
});
vi.mock("next/navigation", () => ({ redirect }));

const { aktifligiDegistir, kuralKaydet, urunKaydet } = await import("./eylemler");

const ATOLYE = "00000000-0000-4000-8000-000000000001";
const URUN = "00000000-0000-4000-8000-000000000101";
const KURAL = "00000000-0000-4000-8000-000000000201";

type Yanit = { data?: unknown; error?: { code: string } | null; count?: number };
type Islem = { tablo: string; tur: string; veri?: unknown; kosullar: [string, unknown][] };

// Her sorgu sırayla bir yanıt alır; yapılan işlemler kaydedilir.
function sahteDb(yanitlar: Yanit[]) {
  const islemler: Islem[] = [];
  const db = {
    from(tablo: string) {
      const islem: Islem = { tablo, tur: "select", kosullar: [] };
      islemler.push(islem);
      const zincir = {
        select: () => zincir,
        update(veri: unknown) {
          Object.assign(islem, { tur: "update", veri });
          return zincir;
        },
        insert(veri: unknown) {
          Object.assign(islem, { tur: "insert", veri });
          return zincir;
        },
        eq(alan: string, deger: unknown) {
          islem.kosullar.push([alan, deger]);
          return zincir;
        },
        single: () => zincir,
        then(coz: (y: Yanit) => unknown) {
          const yanit = yanitlar.shift() ?? { data: null, error: null };
          return Promise.resolve(coz({ error: null, ...yanit }));
        },
      };
      return zincir;
    },
  };
  return { db, islemler };
}

function form(alanlar: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(alanlar)) f.set(k, v);
  return f;
}

function oturum(db: unknown, rol: "sahip" | "calisan" = "sahip") {
  eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE, rol } });
}

const urun = {
  ad: "Duşakabin",
  aciklama: "",
  minGenislikMm: "600",
  maxGenislikMm: "2000",
  minYukseklikMm: "1800",
  maxYukseklikMm: "2200",
};
const kural = { urunId: URUN, ad: "Duşakabin m² fiyatı", hesapTuru: "m2", birimFiyat: "4.500,00" };

beforeEach(() => {
  eylemYetkisi.mockReset();
  revalidatePath.mockReset();
  redirect.mockClear();
});

describe("yetki", () => {
  it("oturum yoksa ya da rol çalışansa veritabanına gitmez", async () => {
    const { db, islemler } = sahteDb([]);
    eylemYetkisi.mockResolvedValue(null);
    expect((await urunKaydet({}, form(urun))).hata).toMatch(/Oturumunuz kapanmış/);

    oturum(db, "calisan");
    for (const sonuc of [
      await urunKaydet({}, form(urun)),
      await kuralKaydet({}, form(kural)),
      await aktifligiDegistir({}, form({ tur: "urun", id: URUN, aktif: "evet" })),
    ]) {
      expect(sonuc.hata).toMatch(/yalnız atölye sahibi/);
    }
    expect(islemler).toEqual([]);
  });

  it("hata sonrası yazılanlar geri döner", async () => {
    oturum(sahteDb([]).db, "calisan");
    const sonuc = await urunKaydet({}, form(urun));
    expect(sonuc.degerler).toMatchObject({ ad: "Duşakabin", minGenislikMm: "600" });
  });
});

describe("urunKaydet", () => {
  it("yeni ürünü oturumdaki atölyeye, addan üretilen kodla ekler ve sayfasına yönlendirir", async () => {
    const { db, islemler } = sahteDb([{ count: 3 }, { data: { id: URUN } }]);
    oturum(db);
    await expect(
      urunKaydet(
        {},
        form({ ...urun, atolyeId: "00000000-0000-4000-8000-000000000999", kod: "hack" }),
      ),
    ).rejects.toThrow(`YONLENDIR:/panel/urunler/${URUN}`);

    expect(islemler[0]).toMatchObject({ tablo: "urun_tipleri", kosullar: [["atolye_id", ATOLYE]] });
    expect(islemler[1]).toMatchObject({
      tablo: "urun_tipleri",
      tur: "insert",
      veri: {
        atolye_id: ATOLYE,
        kod: "dusakabin",
        ad: "Duşakabin",
        aciklama: null,
        min_genislik_mm: 600,
        max_genislik_mm: 2000,
        min_yukseklik_mm: 1800,
        max_yukseklik_mm: 2200,
      },
    });
  });

  it("geçersiz alanlar veritabanına gitmeden alan hatasıyla döner", async () => {
    const { db, islemler } = sahteDb([]);
    oturum(db);
    const sonuc = await urunKaydet({}, form({ ...urun, maxGenislikMm: "500" }));
    expect(sonuc.alanHatalari?.maxGenislikMm).toMatch(/az olamaz/);
    expect(sonuc.degerler?.maxGenislikMm).toBe("500");
    expect(islemler).toEqual([]);
  });

  it("ürün sınırı dolduysa eklemez", async () => {
    const { db, islemler } = sahteDb([{ count: 50 }]);
    oturum(db);
    expect((await urunKaydet({}, form(urun))).hata).toMatch(/En fazla 50 ürün/);
    expect(islemler).toHaveLength(1);
  });

  it("aynı kod (23505) ad alanında anlaşılır mesaj verir", async () => {
    oturum(sahteDb([{ count: 0 }, { data: null, error: { code: "23505" } }]).db);
    const sonuc = await urunKaydet({}, form(urun));
    expect(sonuc.alanHatalari?.ad).toMatch(/zaten var/);
  });

  it("düzenlemede kod değişmez; atölye koşuluyla günceller", async () => {
    const { db, islemler } = sahteDb([{ data: [{ id: URUN }] }]);
    oturum(db);
    const sonuc = await urunKaydet({}, form({ ...urun, urunId: URUN }));
    expect(sonuc.tamam).toMatch(/kaydedildi/);
    expect(islemler[0]?.tur).toBe("update");
    expect(islemler[0]?.veri).not.toHaveProperty("kod");
    expect(islemler[0]?.veri).not.toHaveProperty("atolye_id");
    expect(islemler[0]?.kosullar).toEqual([
      ["id", URUN],
      ["atolye_id", ATOLYE],
    ]);
  });

  it("başka atölyenin ürünü (RLS boş döndürür) bulunamadı sayılır", async () => {
    oturum(sahteDb([{ data: [] }]).db);
    expect((await urunKaydet({}, form({ ...urun, urunId: URUN }))).hata).toMatch(/bulunamadı/);
  });
});

describe("kuralKaydet", () => {
  it("TL girişini kuruş olarak ekler; fiyatı istemciden kuruş olarak almaz", async () => {
    const { db, islemler } = sahteDb([{ count: 2 }, {}]);
    oturum(db);
    const sonuc = await kuralKaydet(
      {},
      form({ ...kural, zorunlu: "evet", birimFiyatKurus: "1", atolyeId: "x" }),
    );
    expect(sonuc).toEqual({ tamam: '"Duşakabin m² fiyatı" eklendi.' });
    expect(islemler[1]).toMatchObject({
      tablo: "fiyat_kurallari",
      tur: "insert",
      veri: {
        atolye_id: ATOLYE,
        urun_tipi_id: URUN,
        kod: "dusakabin_m2_fiyati",
        ad: "Duşakabin m² fiyatı",
        hesap_turu: "m2",
        birim_fiyat_kurus: 450000,
        zorunlu: true,
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith(`/panel/urunler/${URUN}`);
  });

  it("düzenleme kodu ve ürünü değiştirmez; yalnız yeni teklifleri etkilediğini söyler", async () => {
    const { db, islemler } = sahteDb([{ data: [{ id: KURAL }] }]);
    oturum(db);
    const sonuc = await kuralKaydet({}, form({ ...kural, kuralId: KURAL, birimFiyat: "4800" }));
    expect(sonuc.tamam).toMatch(/bundan sonraki tekliflerde/);
    expect(islemler[0]?.veri).toEqual({
      ad: "Duşakabin m² fiyatı",
      hesap_turu: "m2",
      birim_fiyat_kurus: 480000,
      zorunlu: false,
    });
    expect(islemler[0]?.kosullar).toEqual([
      ["id", KURAL],
      ["urun_tipi_id", URUN],
      ["atolye_id", ATOLYE],
    ]);
  });

  it("bozuk fiyat alan hatası verir, girilen metin korunur", async () => {
    const { db, islemler } = sahteDb([]);
    oturum(db);
    const sonuc = await kuralKaydet({}, form({ ...kural, birimFiyat: "4,555" }));
    expect(sonuc.alanHatalari?.birimFiyat).toMatch(/TL olarak/);
    expect(sonuc.degerler?.birimFiyat).toBe("4,555");
    expect(islemler).toEqual([]);
  });

  it("ürün kimliği yoksa ya da bozuksa reddedilir", async () => {
    oturum(sahteDb([]).db);
    for (const urunId of ["", "1"]) {
      expect((await kuralKaydet({}, form({ ...kural, urunId }))).hata).toMatch(/İstek geçersiz/);
    }
  });

  it("başka atölyenin ürününe kural (FK 23503) bulunamadı sayılır", async () => {
    oturum(sahteDb([{ count: 0 }, { error: { code: "23503" } }]).db);
    expect((await kuralKaydet({}, form(kural))).hata).toMatch(/Ürün bulunamadı/);
  });
});

describe("aktifligiDegistir", () => {
  it("pasifleştirme onay kutusu olmadan yazılmaz", async () => {
    const { db, islemler } = sahteDb([]);
    oturum(db);
    const sonuc = await aktifligiDegistir({}, form({ tur: "kural", id: KURAL, aktif: "hayir" }));
    expect(sonuc.hata).toMatch(/onay kutusunu/);
    expect(islemler).toEqual([]);
  });

  it("onaylı pasifleştirme doğru tabloya, atölye koşuluyla yazılır", async () => {
    const { db, islemler } = sahteDb([{ data: [{ urun_tipi_id: URUN }] }]);
    oturum(db);
    const sonuc = await aktifligiDegistir(
      {},
      form({ tur: "kural", id: KURAL, aktif: "hayir", onay: "evet" }),
    );
    expect(sonuc.tamam).toMatch(/Eski teklifler değişmez/);
    expect(islemler[0]).toMatchObject({
      tablo: "fiyat_kurallari",
      tur: "update",
      veri: { aktif: false },
      kosullar: [
        ["id", KURAL],
        ["atolye_id", ATOLYE],
      ],
    });
    expect(revalidatePath).toHaveBeenCalledWith(`/panel/urunler/${URUN}`);
  });

  it("yeniden etkinleştirme onay istemez", async () => {
    const { db, islemler } = sahteDb([{ data: [{ urun_tipi_id: URUN }] }]);
    oturum(db);
    const sonuc = await aktifligiDegistir({}, form({ tur: "urun", id: URUN, aktif: "evet" }));
    expect(sonuc.tamam).toMatch(/yeniden etkin/);
    expect(islemler[0]).toMatchObject({ tablo: "urun_tipleri", veri: { aktif: true } });
  });
});
