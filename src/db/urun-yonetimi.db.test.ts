import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AtolyeOturumu } from "@/lib/auth/sunucu";
import { fiyatHesapla } from "@/lib/pricing";
import { takipGorunumuneDonustur } from "@/lib/talep/takip";

// Gerçek Supabase projesine karşı çalışır: npm run test:db
// Geçici iki atölye ve üç kullanıcı (A sahibi, A çalışanı, B sahibi) oluşturur; sonunda siler.

vi.mock("server-only", () => ({}));
const { atolyeKataloguOku } = await import("@/lib/talep/katalog");
const { takipKoduylaTakipOku } = await import("@/lib/talep/teklif-db");
const { panelOzetiOku } = await import("@/lib/panel/sorgular");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!url || !publishableKey || !secretKey) {
  throw new Error("Supabase ortam değişkenleri eksik (.env.local)");
}

const istemciAyari = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, istemciAyari);
const anonim = createClient(url, publishableKey, istemciAyari);
const ek = randomBytes(4).toString("hex");

type Sonuc = { data: unknown; error: { message: string } | null };

function kontrol<R extends Sonuc>(sonuc: R): NonNullable<R["data"]> {
  if (sonuc.error) throw new Error(sonuc.error.message);
  if (sonuc.data == null) throw new Error("Beklenen veri dönmedi");
  return sonuc.data as NonNullable<R["data"]>;
}

const atolyeler: string[] = [];
const kullanicilar: string[] = [];

async function atolyeKur(harf: string) {
  const slug = `yonetim-${harf}-${ek}`;
  const atolye = kontrol(
    await admin
      .from("atolyeler")
      .insert({ ad: `Yönetim Test ${harf}`, slug })
      .select("id")
      .single(),
  );
  atolyeler.push(atolye.id);
  return { id: atolye.id as string, slug };
}

async function kullaniciKur(ad: string, atolyeId: string, rol: "sahip" | "calisan") {
  const eposta = `yonetim-${ad}-${ek}@example.com`;
  const sifre = `${randomBytes(18).toString("base64url")}Aa1`;
  const olusan = await admin.auth.admin.createUser({
    email: eposta,
    password: sifre,
    email_confirm: true,
  });
  if (olusan.error) throw new Error(olusan.error.message);
  kullanicilar.push(olusan.data.user.id);
  kontrol(
    await admin
      .from("uyeler")
      .insert({ atolye_id: atolyeId, kullanici_id: olusan.data.user.id, rol })
      .select("atolye_id"),
  );
  const db = createClient(url!, publishableKey!, istemciAyari);
  const giris = await db.auth.signInWithPassword({ email: eposta, password: sifre });
  if (giris.error) throw new Error(giris.error.message);
  return db;
}

const urunSatiri = (atolyeId: string) => ({
  atolye_id: atolyeId,
  kod: "dusakabin",
  ad: "Duşakabin",
  min_genislik_mm: 600,
  max_genislik_mm: 2000,
  min_yukseklik_mm: 1800,
  max_yukseklik_mm: 2200,
});

let A: { id: string; slug: string };
let B: { id: string; slug: string };
let sahipA: SupabaseClient;
let calisanA: SupabaseClient;
let sahipB: SupabaseClient;

const oturum = (db: SupabaseClient, atolyeId: string) =>
  ({ db, atolye: { id: atolyeId } }) as unknown as AtolyeOturumu;

beforeAll(async () => {
  A = await atolyeKur("a");
  B = await atolyeKur("b");
  sahipA = await kullaniciKur("sahip-a", A.id, "sahip");
  calisanA = await kullaniciKur("calisan-a", A.id, "calisan");
  sahipB = await kullaniciKur("sahip-b", B.id, "sahip");
});

afterAll(async () => {
  // siparisler → teklifler FK'sı cascade değil; önce siparişler silinir.
  if (atolyeler.length > 0) {
    kontrol(await admin.from("siparisler").delete().in("atolye_id", atolyeler).select("id"));
    kontrol(await admin.from("atolyeler").delete().in("id", atolyeler).select("id"));
  }
  for (const id of kullanicilar) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw new Error(error.message);
  }
});

describe("ürün ve fiyat yönetimi (yalnız sahip)", () => {
  let urunId: string;
  let kuralId: string;

  it("sahip ürün ve kural ekler, fiyatı ve aktifliği değiştirir", async () => {
    const urun = kontrol(
      await sahipA.from("urun_tipleri").insert(urunSatiri(A.id)).select("id").single(),
    );
    urunId = urun.id;
    const kural = kontrol(
      await sahipA
        .from("fiyat_kurallari")
        .insert({
          atolye_id: A.id,
          urun_tipi_id: urunId,
          kod: "temel",
          ad: "m² fiyatı",
          hesap_turu: "m2",
          birim_fiyat_kurus: 450000,
          zorunlu: true,
        })
        .select("id, aktif")
        .single(),
    );
    kuralId = kural.id;
    expect(kural.aktif).toBe(true);

    const guncel = kontrol(
      await sahipA
        .from("fiyat_kurallari")
        .update({ birim_fiyat_kurus: 480000, aktif: false })
        .eq("id", kuralId)
        .select("birim_fiyat_kurus, aktif")
        .single(),
    );
    expect(guncel).toEqual({ birim_fiyat_kurus: 480000, aktif: false });
    kontrol(
      await sahipA.from("fiyat_kurallari").update({ aktif: true }).eq("id", kuralId).select("id"),
    );
  });

  it("çalışan ürün ve kural ekleyemez, değiştiremez", async () => {
    const ekleme = await calisanA
      .from("urun_tipleri")
      .insert({ ...urunSatiri(A.id), kod: "calisan_urunu" });
    expect(ekleme.error?.code).toBe("42501");
    const kuralEkleme = await calisanA.from("fiyat_kurallari").insert({
      atolye_id: A.id,
      urun_tipi_id: urunId,
      kod: "indirim",
      ad: "İndirim",
      hesap_turu: "sabit",
      birim_fiyat_kurus: 0,
    });
    expect(kuralEkleme.error?.code).toBe("42501");

    const urun = await calisanA
      .from("urun_tipleri")
      .update({ aktif: false })
      .eq("id", urunId)
      .select("id");
    const kural = await calisanA
      .from("fiyat_kurallari")
      .update({ birim_fiyat_kurus: 1 })
      .eq("id", kuralId)
      .select("id");
    expect(urun.data).toEqual([]);
    expect(kural.data).toEqual([]);

    // Çalışan okuyabilir (panelde yalnız görüntüleme).
    const okuma = kontrol(
      await calisanA.from("fiyat_kurallari").select("birim_fiyat_kurus").eq("id", kuralId),
    );
    expect(okuma).toEqual([{ birim_fiyat_kurus: 480000 }]);
  });

  it("başka atölyenin sahibi ürün ekleyemez, göremez, değiştiremez", async () => {
    const ekleme = await sahipB
      .from("urun_tipleri")
      .insert({ ...urunSatiri(A.id), kod: "baskasi" });
    expect(ekleme.error?.code).toBe("42501");
    // Kendi atölyesi adına, A'nın ürününe kural bağlayamaz (bileşik yabancı anahtar).
    const kural = await sahipB.from("fiyat_kurallari").insert({
      atolye_id: B.id,
      urun_tipi_id: urunId,
      kod: "sizma",
      ad: "Sızma",
      hesap_turu: "sabit",
      birim_fiyat_kurus: 1,
    });
    expect(kural.error?.code).toBe("23503");
    expect((await sahipB.from("urun_tipleri").select("id").eq("id", urunId)).data).toEqual([]);
    const guncelleme = await sahipB
      .from("fiyat_kurallari")
      .update({ birim_fiyat_kurus: 1 })
      .eq("id", kuralId)
      .select("id");
    expect(guncelleme.data).toEqual([]);
  });

  it("kod sonradan değiştirilemez; ürün ve kural silinemez (sahip dahil)", async () => {
    const kod = await sahipA.from("fiyat_kurallari").update({ kod: "yeni_kod" }).eq("id", kuralId);
    expect(kod.error?.code).toBe("42501");
    for (const sonuc of [
      await sahipA.from("fiyat_kurallari").delete().eq("id", kuralId),
      await sahipA.from("urun_tipleri").delete().eq("id", urunId),
      await sahipA.from("teklif_kalemleri").delete().eq("atolye_id", A.id),
    ]) {
      expect(sonuc.error?.code).toBe("42501");
    }
  });
});

describe("yeni ürün koda dokunmadan müşteriye açılır (bitti ölçütü)", () => {
  it("zorunlu aktif kural eklenince katalogda görünür, fiyat mevcut formüllerle hesaplanır", async () => {
    const urun = kontrol(
      await sahipA
        .from("urun_tipleri")
        .insert({ ...urunSatiri(A.id), kod: "cam_kabin", ad: "Cam kabin" })
        .select("id")
        .single(),
    );
    const kuralEkle = (satir: Record<string, unknown>) =>
      sahipA
        .from("fiyat_kurallari")
        .insert({ atolye_id: A.id, urun_tipi_id: urun.id, ...satir })
        .select("id")
        .single();

    // Zorunlu kural yokken fiyat hesaplanamaz; müşteri ürünü görmez.
    kontrol(
      await kuralEkle({
        kod: "buzlu_cam",
        ad: "Buzlu cam farkı",
        hesap_turu: "m2",
        birim_fiyat_kurus: 60000,
      }),
    );
    const once = await atolyeKataloguOku(A.slug);
    expect(once?.urunler.map((u) => u.kod)).not.toContain("cam_kabin");

    kontrol(
      await kuralEkle({
        kod: "temel",
        ad: "m² fiyatı",
        hesap_turu: "m2",
        birim_fiyat_kurus: 450000,
        zorunlu: true,
      }),
    );
    kontrol(
      await kuralEkle({
        kod: "montaj",
        ad: "Montaj",
        hesap_turu: "sabit",
        birim_fiyat_kurus: 75000,
        zorunlu: true,
      }),
    );
    const pasif = kontrol(
      await kuralEkle({
        kod: "eski_renk",
        ad: "Eski renk",
        hesap_turu: "m2",
        birim_fiyat_kurus: 1,
        aktif: false,
      }),
    );
    expect(pasif.id).toBeDefined();

    const katalog = await atolyeKataloguOku(A.slug);
    const camKabin = katalog?.urunler.find((u) => u.kod === "cam_kabin");
    expect(camKabin).toBeDefined();
    expect(camKabin!.fiyat.kurallar.map((k) => k.kod).sort()).toEqual([
      "buzlu_cam",
      "montaj",
      "temel",
    ]);
    expect(katalog?.aiKatalogu?.urunler.find((u) => u.kod === "cam_kabin")?.secenekler).toEqual([
      { kod: "buzlu_cam", ad: "Buzlu cam farkı", miktarli: false },
    ]);

    // 1000 × 2000 mm = 2 m²: 2 × 4.500 + 2 × 600 (buzlu) + 750 montaj = 10.950,00 ₺
    const fiyat = fiyatHesapla(
      { genislikMm: 1000, yukseklikMm: 2000, adet: 1, secenekler: { buzlu_cam: true } },
      camKabin!.fiyat,
    );
    expect(fiyat).toMatchObject({ ok: true, toplamKurus: 1095000 });
    // Pasif kural seçilemez.
    const pasifSecim = fiyatHesapla(
      { genislikMm: 1000, yukseklikMm: 2000, adet: 1, secenekler: { eski_renk: true } },
      camKabin!.fiyat,
    );
    expect(pasifSecim).toMatchObject({ ok: false, hata: { kod: "BILINMEYEN_SECENEK" } });

    // Pasif ürün katalogdan kalkar.
    kontrol(
      await sahipA.from("urun_tipleri").update({ aktif: false }).eq("id", urun.id).select("id"),
    );
    const sonra = await atolyeKataloguOku(A.slug);
    expect(sonra?.urunler.map((u) => u.kod) ?? []).not.toContain("cam_kabin");
  });
});

describe("eski tekliflerin fiyatı değişmez", () => {
  let urunId: string;
  let kuralId: string;

  async function teklifKur(durum: "taslak" | "gonderildi") {
    const teklif = kontrol(
      await admin
        .from("teklifler")
        .insert({ atolye_id: A.id, durum, musteri_ad: "Ayşe Kaya", toplam_kurus: 993600 })
        .select("id, takip_kodu")
        .single(),
    );
    const kalem = kontrol(
      await admin
        .from("teklif_kalemleri")
        .insert({
          atolye_id: A.id,
          teklif_id: teklif.id,
          urun_tipi_id: urunId,
          genislik_mm: 1200,
          yukseklik_mm: 1800,
          secenekler: { antrasit: true },
          birim_fiyat_kurus: 993600,
          tutar_kurus: 993600,
        })
        .select("id")
        .single(),
    );
    return {
      id: teklif.id as string,
      takipKodu: teklif.takip_kodu as string,
      kalemId: kalem.id as string,
    };
  }

  beforeAll(async () => {
    const urun = kontrol(
      await admin
        .from("urun_tipleri")
        .insert({ ...urunSatiri(A.id), kod: "pencere", ad: "Pencere" })
        .select("id")
        .single(),
    );
    urunId = urun.id;
    const kural = kontrol(
      await admin
        .from("fiyat_kurallari")
        .insert({
          atolye_id: A.id,
          urun_tipi_id: urunId,
          kod: "antrasit",
          ad: "Antrasit renk farkı",
          hesap_turu: "m2",
          birim_fiyat_kurus: 95000,
        })
        .select("id")
        .single(),
    );
    kuralId = kural.id;
  });

  it("kural fiyatı değişip kural pasifleşse de gönderilmiş teklif aynı tutar ve seçenek adıyla görünür", async () => {
    const t = await teklifKur("gonderildi");
    kontrol(
      await sahipA
        .from("fiyat_kurallari")
        .update({ birim_fiyat_kurus: 150000, aktif: false })
        .eq("id", kuralId)
        .select("id"),
    );

    const gorunum = takipGorunumuneDonustur(await takipKoduylaTakipOku(t.takipKodu));
    expect(gorunum.toplamKurus).toBe(993600);
    expect(gorunum.kalemler).toEqual([
      expect.objectContaining({
        urunAdi: "Pencere",
        birimFiyatKurus: 993600,
        tutarKurus: 993600,
        secenekler: ["Antrasit renk farkı"],
      }),
    ]);
  });

  it("gönderilmiş teklifin kalemi ve toplamı değiştirilemez (secret key dahil)", async () => {
    const t = await teklifKur("gonderildi");
    for (const db of [sahipA, calisanA, admin]) {
      const kalem = await db
        .from("teklif_kalemleri")
        .update({ birim_fiyat_kurus: 1, tutar_kurus: 1 })
        .eq("id", t.kalemId);
      expect(kalem.error?.code).toBe("23514");
      const toplam = await db.from("teklifler").update({ toplam_kurus: 1 }).eq("id", t.id);
      expect(toplam.error?.code).toBe("23514");
    }
    const satir = kontrol(
      await admin
        .from("teklif_kalemleri")
        .select("birim_fiyat_kurus, tutar_kurus")
        .eq("id", t.kalemId)
        .single(),
    );
    expect(satir).toEqual({ birim_fiyat_kurus: 993600, tutar_kurus: 993600 });

    // Durum değişikliği (ör. onay) tutara dokunmadığı için engellenmez.
    kontrol(
      await sahipA.from("teklifler").update({ durum: "reddedildi" }).eq("id", t.id).select("id"),
    );
  });

  it("taslak teklif düzenlenebilir", async () => {
    const t = await teklifKur("taslak");
    kontrol(
      await sahipA
        .from("teklif_kalemleri")
        .update({ birim_fiyat_kurus: 500000, tutar_kurus: 500000 })
        .eq("id", t.kalemId)
        .select("id"),
    );
    kontrol(
      await sahipA.from("teklifler").update({ toplam_kurus: 500000 }).eq("id", t.id).select("id"),
    );
  });

  it("gönderilmiş teklif taslağa dönemez; fiyat kilidi durumla aşılamaz (secret key dahil)", async () => {
    const t = await teklifKur("gonderildi");
    for (const db of [sahipA, calisanA, admin]) {
      const { error } = await db.from("teklifler").update({ durum: "taslak" }).eq("id", t.id);
      expect(error?.code).toBe("23514");
    }
    const satir = kontrol(await admin.from("teklifler").select("durum").eq("id", t.id).single());
    expect(satir.durum).toBe("gonderildi");
  });

  it("üye teklifi müşteri yerine onaylayamaz ve kendisi sipariş açamaz", async () => {
    const t = await teklifKur("gonderildi");
    for (const db of [sahipA, calisanA]) {
      const onay = await db.from("teklifler").update({ durum: "onaylandi" }).eq("id", t.id);
      expect(onay.error?.code).toBe("42501");
      const siparis = await db
        .from("siparisler")
        .insert({ atolye_id: A.id, teklif_id: t.id, durum: "teslim_edildi" });
      expect(siparis.error?.code).toBe("42501");
    }
    const satir = kontrol(await admin.from("teklifler").select("durum").eq("id", t.id).single());
    expect(satir.durum).toBe("gonderildi");
  });

  it("üye gönderilmiş teklife kalem ekleyemez; yeni teklifi yalnız taslak açar", async () => {
    const t = await teklifKur("gonderildi");
    const kalem = await calisanA.from("teklif_kalemleri").insert({
      atolye_id: A.id,
      teklif_id: t.id,
      urun_tipi_id: urunId,
      genislik_mm: 1000,
      yukseklik_mm: 1000,
      birim_fiyat_kurus: 1,
      tutar_kurus: 1,
    });
    expect(kalem.error?.code).toBe("23514");
    const teklif = await calisanA
      .from("teklifler")
      .insert({ atolye_id: A.id, durum: "onaylandi", musteri_ad: "Sahte Onay" });
    expect(teklif.error?.code).toBe("42501");
  });
});

describe("panel özeti (tek çağrı)", () => {
  it("süresi geçmemiş bekleyen teklifleri ve açık siparişleri sayar; başka atölyeye sıfır", async () => {
    const teklifler = kontrol(
      await admin
        .from("teklifler")
        .insert([
          { atolye_id: B.id, durum: "gonderildi", musteri_ad: "Bir", toplam_kurus: 100000 },
          { atolye_id: B.id, durum: "gonderildi", musteri_ad: "İki", toplam_kurus: 250050 },
          {
            atolye_id: B.id,
            durum: "gonderildi",
            musteri_ad: "Eski",
            toplam_kurus: 999,
            gecerlilik_tarihi: "2020-01-01",
          },
          { atolye_id: B.id, durum: "taslak", musteri_ad: "Taslak", toplam_kurus: 777 },
          ...["alindi", "uretimde", "hazir", "hazir", "teslim_edildi", "iptal"].map((_, i) => ({
            atolye_id: B.id,
            durum: "onaylandi",
            musteri_ad: `Sipariş ${i}`,
            toplam_kurus: 1,
          })),
        ])
        .select("id, durum"),
    ) as { id: string; durum: string }[];
    const onaylilar = teklifler.filter((t) => t.durum === "onaylandi");
    kontrol(
      await admin
        .from("siparisler")
        .insert(
          ["alindi", "uretimde", "hazir", "hazir", "teslim_edildi", "iptal"].map((durum, i) => ({
            atolye_id: B.id,
            teklif_id: onaylilar[i]!.id,
            durum,
          })),
        )
        .select("id"),
    );

    expect(await panelOzetiOku(oturum(sahipB, B.id))).toEqual({
      bekleyenTeklif: 2,
      bekleyenTutarKurus: 350050,
      aktifSiparis: 4,
      siparisler: { alindi: 1, uretimde: 1, hazir: 2 },
    });
    expect(await panelOzetiOku(oturum(sahipA, B.id))).toEqual({
      bekleyenTeklif: 0,
      bekleyenTutarKurus: 0,
      aktifSiparis: 0,
      siparisler: { alindi: 0, uretimde: 0, hazir: 0 },
    });
    const anonimCagri = await anonim.rpc("panel_ozeti", { p_atolye_id: B.id });
    expect(anonimCagri.error?.code).toBe("42501");
  });
});
