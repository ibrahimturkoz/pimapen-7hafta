import { beforeEach, describe, expect, it, vi } from "vitest";

const eylemYetkisi = vi.fn();
vi.mock("@/lib/auth/sunucu", () => ({ eylemYetkisi }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const after = vi.fn();
vi.mock("next/server", () => ({ after }));
const durumuBildir = vi.fn();
vi.mock("@/lib/panel/bildirim", () => ({ BILDIRIM_SECIMI: "id", durumuBildir }));

const { siparisDurumunuGuncelle } = await import("./eylemler");

const SIPARIS = "00000000-0000-4000-8000-000000000005";
const ATOLYE = "00000000-0000-4000-8000-000000000001";

type Yanit = { data: unknown; error: { code: string } | null };

function sahteDb(yanit: Yanit) {
  const kayit = { tablo: "", guncelleme: null as unknown, kosullar: [] as [string, unknown][] };
  const zincir = {
    update(veri: unknown) {
      kayit.guncelleme = veri;
      return zincir;
    },
    eq(alan: string, deger: unknown) {
      kayit.kosullar.push([alan, deger]);
      return zincir;
    },
    select: async () => yanit,
  };
  return {
    kayit,
    db: {
      from(tablo: string) {
        kayit.tablo = tablo;
        return zincir;
      },
    },
  };
}

function form(alanlar: Record<string, string>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(alanlar)) f.set(k, v);
  return f;
}

const gecerli = { siparisId: SIPARIS, onceki: "alindi", yeni: "uretimde" };

beforeEach(() => {
  eylemYetkisi.mockReset();
  after.mockReset();
  durumuBildir.mockReset();
});

describe("siparisDurumunuGuncelle", () => {
  it("oturum ya da üyelik yoksa veritabanına gitmez", async () => {
    eylemYetkisi.mockResolvedValue(null);
    const sonuc = await siparisDurumunuGuncelle({}, form(gecerli));
    expect(sonuc.hata).toMatch(/Oturumunuz kapanmış/);
  });

  it("geçerli geçişi atölye ve önceki durum koşuluyla yazar", async () => {
    const { db, kayit } = sahteDb({ data: [{ id: SIPARIS }], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });

    const sonuc = await siparisDurumunuGuncelle({}, form(gecerli));
    expect(sonuc).toEqual({ tamam: 'Durum "Üretimde" olarak kaydedildi.' });
    expect(kayit.tablo).toBe("siparisler");
    expect(kayit.guncelleme).toEqual({ durum: "uretimde" });
    expect(kayit.kosullar).toEqual([
      ["id", SIPARIS],
      ["atolye_id", ATOLYE],
      ["durum", "alindi"],
    ]);
  });

  it("e-postayı yanıttan sonraya bırakır, güncellenen satırla", async () => {
    const satir = { id: SIPARIS, teklifler: null, atolyeler: { ad: "A", telefon: null } };
    const { db } = sahteDb({ data: [satir], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });

    const sonuc = await siparisDurumunuGuncelle({}, form(gecerli));
    expect(sonuc.tamam).toBeDefined();
    expect(durumuBildir).not.toHaveBeenCalled();
    expect(after).toHaveBeenCalledTimes(1);

    await after.mock.calls[0]?.[0]();
    expect(durumuBildir).toHaveBeenCalledWith(satir, "uretimde");
  });

  it("durum yazılamazsa e-posta planlanmaz", async () => {
    for (const yanit of [
      { data: [], error: null },
      { data: null, error: { code: "23514" } },
    ]) {
      const { db } = sahteDb(yanit);
      eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });
      await siparisDurumunuGuncelle({}, form(gecerli));
    }
    expect(after).not.toHaveBeenCalled();
  });

  it("formdan gelen atölye kimliği yok sayılır", async () => {
    const { db, kayit } = sahteDb({ data: [{ id: SIPARIS }], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });
    await siparisDurumunuGuncelle(
      {},
      form({ ...gecerli, atolyeId: "00000000-0000-4000-8000-000000000999" }),
    );
    expect(kayit.kosullar).toContainEqual(["atolye_id", ATOLYE]);
  });

  it("geçersiz geçiş veritabanına gitmeden reddedilir", async () => {
    const { db, kayit } = sahteDb({ data: [], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });
    for (const [onceki, yeni] of [
      ["alindi", "hazir"],
      ["uretimde", "alindi"],
      ["teslim_edildi", "iptal"],
      ["iptal", "uretimde"],
      ["hazir", "hazir"],
    ] as const) {
      const sonuc = await siparisDurumunuGuncelle({}, form({ siparisId: SIPARIS, onceki, yeni }));
      expect(sonuc.hata).toMatch(/geçilemez/);
    }
    expect(kayit.tablo).toBe("");
  });

  it("geri alınamaz durum onay kutusu olmadan yazılmaz", async () => {
    const { db, kayit } = sahteDb({ data: [{ id: SIPARIS }], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });

    const onaysiz = await siparisDurumunuGuncelle({}, form({ ...gecerli, yeni: "iptal" }));
    expect(onaysiz.hata).toMatch(/geri alınamaz/);
    expect(kayit.tablo).toBe("");

    const onayli = await siparisDurumunuGuncelle(
      {},
      form({ ...gecerli, yeni: "iptal", onay: "evet" }),
    );
    expect(onayli.tamam).toMatch(/İptal edildi/);
  });

  it("bozuk girdi reddedilir", async () => {
    const { db } = sahteDb({ data: [], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });
    for (const bozuk of [
      { ...gecerli, siparisId: "1" },
      { ...gecerli, yeni: "silindi" },
      { ...gecerli, onceki: "" },
      { ...gecerli, yeni: "iptal", onay: "true" },
    ]) {
      expect((await siparisDurumunuGuncelle({}, form(bozuk))).hata).toMatch(/İstek geçersiz/);
    }
  });

  it("bu arada değişmiş sipariş üzerine yazılmaz", async () => {
    const { db } = sahteDb({ data: [], error: null });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });
    const sonuc = await siparisDurumunuGuncelle({}, form(gecerli));
    expect(sonuc.hata).toMatch(/bu arada değişmiş/);
  });

  it("veritabanı geçişi reddederse (23514) anlaşılır mesaj döner", async () => {
    const { db } = sahteDb({ data: null, error: { code: "23514" } });
    eylemYetkisi.mockResolvedValue({ db, atolye: { id: ATOLYE } });
    const sonuc = await siparisDurumunuGuncelle({}, form(gecerli));
    expect(sonuc.hata).toMatch(/izin verilmiyor/);
  });
});
