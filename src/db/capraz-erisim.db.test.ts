import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Gerçek Supabase projesine karşı çalışır: npm run test:db
// Geçici iki atölye ve iki kullanıcı oluşturur, sonunda siler.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!url || !publishableKey || !secretKey) {
  throw new Error("Supabase ortam değişkenleri eksik (.env.local)");
}

const istemciAyari = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, istemciAyari);
const anonim = createClient(url, publishableKey, istemciAyari);

const TABLOLAR = [
  "atolyeler",
  "uyeler",
  "urun_tipleri",
  "fiyat_kurallari",
  "teklifler",
  "teklif_kalemleri",
  "siparisler",
  "durum_gecmisi",
] as const;

type Atolye = {
  id: string;
  kullaniciId: string;
  urunTipiId: string;
  teklifId: string;
  siparisId: string;
  takipKodu: string;
  istemci: SupabaseClient;
};

const ek = randomBytes(4).toString("hex");
const olusanKullanicilar: string[] = [];
const olusanAtolyeler: string[] = [];

type Sonuc = { data: unknown; error: { message: string } | null };

function basarili(sonuc: Sonuc): void {
  if (sonuc.error) throw new Error(sonuc.error.message);
}

function kontrol<R extends Sonuc>(sonuc: R): NonNullable<R["data"]> {
  basarili(sonuc);
  if (sonuc.data == null) throw new Error("Beklenen veri dönmedi");
  return sonuc.data as NonNullable<R["data"]>;
}

async function atolyeKur(harf: string): Promise<Atolye> {
  const eposta = `rls-${harf}-${ek}@example.com`;
  const sifre = `${randomBytes(18).toString("base64url")}Aa1`;

  const olusan = await admin.auth.admin.createUser({
    email: eposta,
    password: sifre,
    email_confirm: true,
  });
  basarili(olusan);
  const kullanici = olusan.data.user;
  if (!kullanici) throw new Error("Test kullanıcısı oluşturulamadı");
  olusanKullanicilar.push(kullanici.id);

  const atolye = kontrol(
    await admin
      .from("atolyeler")
      .insert({ ad: `Test Atölyesi ${harf.toUpperCase()}`, slug: `test-${harf}-${ek}` })
      .select("id")
      .single(),
  );
  olusanAtolyeler.push(atolye.id);

  basarili(
    await admin
      .from("uyeler")
      .insert({ atolye_id: atolye.id, kullanici_id: kullanici.id, rol: "sahip" }),
  );

  const urunTipi = kontrol(
    await admin
      .from("urun_tipleri")
      .insert({
        atolye_id: atolye.id,
        kod: "pvc_pencere",
        ad: "PVC pencere",
        min_genislik_mm: 400,
        max_genislik_mm: 3000,
        min_yukseklik_mm: 400,
        max_yukseklik_mm: 2400,
      })
      .select("id")
      .single(),
  );

  basarili(
    await admin.from("fiyat_kurallari").insert({
      atolye_id: atolye.id,
      urun_tipi_id: urunTipi.id,
      kod: "temel",
      ad: "m² fiyatı",
      hesap_turu: "m2",
      birim_fiyat_kurus: 520000,
      zorunlu: true,
    }),
  );

  const teklif = kontrol(
    await admin
      .from("teklifler")
      .insert({ atolye_id: atolye.id, musteri_ad: "Ayşe Kaya", toplam_kurus: 936000 })
      .select("id, takip_kodu")
      .single(),
  );

  basarili(
    await admin.from("teklif_kalemleri").insert({
      atolye_id: atolye.id,
      teklif_id: teklif.id,
      urun_tipi_id: urunTipi.id,
      genislik_mm: 1500,
      yukseklik_mm: 1200,
      birim_fiyat_kurus: 936000,
      tutar_kurus: 936000,
    }),
  );

  const siparis = kontrol(
    await admin
      .from("siparisler")
      .insert({ atolye_id: atolye.id, teklif_id: teklif.id })
      .select("id")
      .single(),
  );

  const istemci = createClient(url!, publishableKey!, istemciAyari);
  basarili(await istemci.auth.signInWithPassword({ email: eposta, password: sifre }));

  return {
    id: atolye.id,
    kullaniciId: kullanici.id,
    urunTipiId: urunTipi.id,
    teklifId: teklif.id,
    siparisId: siparis.id,
    takipKodu: teklif.takip_kodu,
    istemci,
  };
}

let a: Atolye;
let b: Atolye;

beforeAll(async () => {
  a = await atolyeKur("a");
  b = await atolyeKur("b");
});

afterAll(async () => {
  if (olusanAtolyeler.length > 0) {
    basarili(await admin.from("atolyeler").delete().in("id", olusanAtolyeler));
  }
  for (const id of olusanKullanicilar) {
    basarili(await admin.auth.admin.deleteUser(id));
  }
});

describe("anonim rol", () => {
  it.each(TABLOLAR)("%s tablosuna doğrudan erişemez", async (tablo) => {
    const kolon = tablo === "atolyeler" ? "id" : "atolye_id";
    const { data, error } = await anonim.from(tablo).select(kolon).limit(1);
    expect(data).toBeNull();
    expect(error?.code).toBe("42501");
  });
});

describe("çapraz atölye okuma", () => {
  it.each(TABLOLAR)("A, %s tablosunda B'nin satırını göremez", async (tablo) => {
    const kolon = tablo === "atolyeler" ? "id" : "atolye_id";
    const rows = kontrol(await a.istemci.from(tablo).select(kolon).eq(kolon, b.id));
    expect(rows).toEqual([]);
  });

  it.each(TABLOLAR)("A, %s tablosunda yalnız kendi satırlarını görür", async (tablo) => {
    const kolon = tablo === "atolyeler" ? "id" : "atolye_id";
    const rows = kontrol(await a.istemci.from(tablo).select(kolon));
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows as unknown as Record<string, string>[]) {
      expect(row[kolon]).toBe(a.id);
    }
  });

  it("B de A'nın teklifini göremez (simetri)", async () => {
    const rows = kontrol(await b.istemci.from("teklifler").select("id").eq("id", a.teklifId));
    expect(rows).toEqual([]);
  });

  it("A, B'nin takip koduyla teklif bulamaz", async () => {
    const rows = kontrol(
      await a.istemci.from("teklifler").select("id").eq("takip_kodu", b.takipKodu),
    );
    expect(rows).toEqual([]);
  });
});

describe("çapraz atölye yazma", () => {
  it("A, B adına ürün tipi ekleyemez", async () => {
    const { error } = await a.istemci.from("urun_tipleri").insert({
      atolye_id: b.id,
      kod: "sizma",
      ad: "Sızma denemesi",
      min_genislik_mm: 1,
      max_genislik_mm: 2,
      min_yukseklik_mm: 1,
      max_yukseklik_mm: 2,
    });
    expect(error?.code).toBe("42501");
  });

  it("A, B adına teklif ekleyemez", async () => {
    const { error } = await a.istemci
      .from("teklifler")
      .insert({ atolye_id: b.id, musteri_ad: "Sızma denemesi" });
    expect(error?.code).toBe("42501");
  });

  it("A, B adına sipariş ekleyemez", async () => {
    const { error } = await a.istemci
      .from("siparisler")
      .insert({ atolye_id: b.id, teklif_id: b.teklifId });
    expect(error?.code).toBe("42501");
  });

  it("A, kendi atölyesi adına B'nin teklifine kalem ekleyemez", async () => {
    const { error } = await a.istemci.from("teklif_kalemleri").insert({
      atolye_id: a.id,
      teklif_id: b.teklifId,
      urun_tipi_id: a.urunTipiId,
      genislik_mm: 1000,
      yukseklik_mm: 1000,
      birim_fiyat_kurus: 1,
      tutar_kurus: 1,
    });
    expect(error?.code).toBe("23503");
  });

  it("A, kendini B'ye üye yapamaz", async () => {
    const { error } = await a.istemci
      .from("uyeler")
      .insert({ atolye_id: b.id, kullanici_id: a.kullaniciId, rol: "sahip" });
    expect(error?.code).toBe("42501");
  });

  it("A, durum geçmişine kayıt ekleyemez", async () => {
    const { error } = await a.istemci
      .from("durum_gecmisi")
      .insert({ atolye_id: a.id, teklif_id: a.teklifId, yeni_durum: "onaylandi" });
    expect(error?.code).toBe("42501");
  });

  it("A, B'nin teklifini ve siparişini güncelleyemez", async () => {
    const teklif = kontrol(
      await a.istemci
        .from("teklifler")
        .update({ toplam_kurus: 1 })
        .eq("id", b.teklifId)
        .select("id"),
    );
    const siparis = kontrol(
      await a.istemci
        .from("siparisler")
        .update({ durum: "iptal" })
        .eq("id", b.siparisId)
        .select("id"),
    );
    expect(teklif).toEqual([]);
    expect(siparis).toEqual([]);

    const gercek = kontrol(
      await admin.from("teklifler").select("toplam_kurus").eq("id", b.teklifId).single(),
    );
    expect(gercek.toplam_kurus).toBe(936000);
  });

  it("A, B'nin atölye bilgisini güncelleyemez", async () => {
    const rows = kontrol(
      await a.istemci.from("atolyeler").update({ ad: "Ele geçirildi" }).eq("id", b.id).select("id"),
    );
    expect(rows).toEqual([]);
  });

  // Faz 11'den beri silme kimseye açık değil (pasifleştirme var); yetki hatası döner.
  it("A, B'nin ürün tipini ve fiyat kuralını silemez", async () => {
    const kuralSilme = await a.istemci.from("fiyat_kurallari").delete().eq("atolye_id", b.id);
    const urunSilme = await a.istemci.from("urun_tipleri").delete().eq("id", b.urunTipiId);
    expect(kuralSilme.error?.code).toBe("42501");
    expect(urunSilme.error?.code).toBe("42501");

    const urun = kontrol(await admin.from("urun_tipleri").select("id").eq("id", b.urunTipiId));
    const kural = kontrol(await admin.from("fiyat_kurallari").select("id").eq("atolye_id", b.id));
    expect(urun).toHaveLength(1);
    expect(kural).toHaveLength(1);
  });

  it("A, kendi satırını B'ye taşıyamaz", async () => {
    const { error } = await a.istemci
      .from("teklifler")
      .update({ atolye_id: b.id })
      .eq("id", a.teklifId);
    expect(error?.code).toBe("42501");
  });
});

describe("takip kodu", () => {
  it("en az 128 bit, URL güvenli ve benzersiz", () => {
    for (const kod of [a.takipKodu, b.takipKodu]) {
      expect(kod).toMatch(/^[A-Za-z0-9_-]{22,}$/);
    }
    expect(a.takipKodu).not.toBe(b.takipKodu);
  });

  it("istemci takip kodunu belirleyemez", async () => {
    const { error } = await a.istemci
      .from("teklifler")
      .insert({ atolye_id: a.id, musteri_ad: "Deneme", takip_kodu: `tahmin-${randomUUID()}` });
    expect(error?.code).toBe("42501");
  });
});

describe("durum geçmişi", () => {
  it("durum değişimi tetikleyiciyle kaydedilir", async () => {
    basarili(
      await a.istemci.from("teklifler").update({ durum: "gonderildi" }).eq("id", a.teklifId),
    );
    const gecmis = kontrol(
      await a.istemci
        .from("durum_gecmisi")
        .select("onceki_durum, yeni_durum, degistiren_id")
        .eq("teklif_id", a.teklifId)
        .order("id"),
    );
    expect(gecmis).toEqual([
      { onceki_durum: null, yeni_durum: "taslak", degistiren_id: null },
      { onceki_durum: "taslak", yeni_durum: "gonderildi", degistiren_id: a.kullaniciId },
    ]);
  });
});
