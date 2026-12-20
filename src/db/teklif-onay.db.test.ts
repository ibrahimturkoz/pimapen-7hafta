import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { takipGorunumuneDonustur } from "@/lib/talep/takip";

// Gerçek Supabase projesine karşı çalışır: npm run test:db
// Geçici bir atölye ve teklifler oluşturur, sonunda siler.

vi.mock("server-only", () => ({}));
const { takipKoduylaTakipOku } = await import("@/lib/talep/teklif-db");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!url || !publishableKey || !secretKey) {
  throw new Error("Supabase ortam değişkenleri eksik (.env.local)");
}

const istemciAyari = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secretKey, istemciAyari);
const anonim = createClient(url, publishableKey, istemciAyari);

type Sonuc = { data: unknown; error: { message: string } | null };

function kontrol<R extends Sonuc>(sonuc: R): NonNullable<R["data"]> {
  if (sonuc.error) throw new Error(sonuc.error.message);
  if (sonuc.data == null) throw new Error("Beklenen veri dönmedi");
  return sonuc.data as NonNullable<R["data"]>;
}

let atolyeId: string;
let urunTipiId: string;

async function teklifKur(ek: Record<string, unknown> = {}) {
  const teklif = kontrol(
    await admin
      .from("teklifler")
      .insert({ atolye_id: atolyeId, musteri_ad: "Ayşe Kaya", toplam_kurus: 936000, ...ek })
      .select("id, takip_kodu")
      .single(),
  );
  kontrol(
    await admin
      .from("teklif_kalemleri")
      .insert({
        atolye_id: atolyeId,
        teklif_id: teklif.id,
        urun_tipi_id: urunTipiId,
        genislik_mm: 1500,
        yukseklik_mm: 1200,
        birim_fiyat_kurus: 936000,
        tutar_kurus: 936000,
      })
      .select("id"),
  );
  return teklif as { id: string; takip_kodu: string };
}

const onayla = async (kod: string) =>
  kontrol(await admin.rpc("teklif_onayla", { p_takip_kodu: kod })) as string;

async function teklifDurumu(id: string) {
  return kontrol(await admin.from("teklifler").select("durum").eq("id", id).single()).durum;
}

async function siparisler(teklifId: string) {
  return kontrol(await admin.from("siparisler").select("id, durum").eq("teklif_id", teklifId));
}

beforeAll(async () => {
  const ek = randomBytes(4).toString("hex");
  const atolye = kontrol(
    await admin
      .from("atolyeler")
      .insert({ ad: "Onay Test Atölyesi", slug: `onay-${ek}` })
      .select("id")
      .single(),
  );
  atolyeId = atolye.id;
  const urun = kontrol(
    await admin
      .from("urun_tipleri")
      .insert({
        atolye_id: atolyeId,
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
  urunTipiId = urun.id;
});

afterAll(async () => {
  if (!atolyeId) return;
  // siparisler → teklifler FK'sı cascade değil; önce siparişler silinir.
  kontrol(await admin.from("siparisler").delete().eq("atolye_id", atolyeId).select("id"));
  kontrol(await admin.from("atolyeler").delete().eq("id", atolyeId).select("id"));
});

describe("teklif_onayla", () => {
  it("eşzamanlı 5 onay (çift tıklama) tek sipariş açar", async () => {
    const t = await teklifKur({ durum: "gonderildi" });
    const sonuclar = await Promise.all(Array.from({ length: 5 }, () => onayla(t.takip_kodu)));

    expect(sonuclar.filter((s) => s === "onaylandi")).toHaveLength(1);
    expect(sonuclar.filter((s) => s === "zaten_onayli")).toHaveLength(4);
    expect(await teklifDurumu(t.id)).toBe("onaylandi");
    expect(await siparisler(t.id)).toEqual([{ id: expect.any(String), durum: "alindi" }]);

    expect(await onayla(t.takip_kodu)).toBe("zaten_onayli");
    expect(await siparisler(t.id)).toHaveLength(1);
  });

  it("onay ve sipariş durum geçmişine yazılır", async () => {
    const t = await teklifKur({ durum: "gonderildi" });
    await onayla(t.takip_kodu);
    const [siparis] = await siparisler(t.id);
    const teklifGecmisi = kontrol(
      await admin.from("durum_gecmisi").select("yeni_durum").eq("teklif_id", t.id).order("id"),
    );
    const siparisGecmisi = kontrol(
      await admin.from("durum_gecmisi").select("yeni_durum").eq("siparis_id", siparis!.id),
    );
    expect(teklifGecmisi.map((g) => g.yeni_durum)).toEqual(["gonderildi", "onaylandi"]);
    expect(siparisGecmisi.map((g) => g.yeni_durum)).toEqual(["alindi"]);
  });

  it("süresi geçmiş teklif onaylanamaz ve süresi doldu olarak işaretlenir", async () => {
    const t = await teklifKur({ durum: "gonderildi", gecerlilik_tarihi: "2026-01-01" });
    expect(await onayla(t.takip_kodu)).toBe("suresi_doldu");
    expect(await teklifDurumu(t.id)).toBe("suresi_doldu");
    expect(await siparisler(t.id)).toEqual([]);
    expect(await onayla(t.takip_kodu)).toBe("onaylanamaz");
  });

  it("geçerliliğin son günü onaylanabilir", async () => {
    const bugun = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(
      new Date(),
    );
    const t = await teklifKur({ durum: "gonderildi", gecerlilik_tarihi: bugun });
    expect(await onayla(t.takip_kodu)).toBe("onaylandi");
  });

  it("taslak, reddedilmiş, olmayan ve bozuk kod onaylanamaz", async () => {
    const taslak = await teklifKur();
    const red = await teklifKur({ durum: "reddedildi" });
    expect(await onayla(taslak.takip_kodu)).toBe("yok");
    expect(await onayla(red.takip_kodu)).toBe("onaylanamaz");
    expect(await onayla("AbCdEfGhIjKlMnOpQrStUv")).toBe("yok");
    expect(await onayla("' or 1=1 --")).toBe("yok");
    expect(await siparisler(taslak.id)).toEqual([]);
    expect(await siparisler(red.id)).toEqual([]);
  });

  it("anonim rol fonksiyonu çağıramaz", async () => {
    const t = await teklifKur({ durum: "gonderildi" });
    const { error } = await anonim.rpc("teklif_onayla", { p_takip_kodu: t.takip_kodu });
    expect(error?.code).toBe("42501");
    expect(await teklifDurumu(t.id)).toBe("gonderildi");
  });
});

describe("takip sorgusu", () => {
  it("teklif, kalemler, sipariş ve geçmiş tek sorguda gelir; kişisel veri yok", async () => {
    const t = await teklifKur({ durum: "gonderildi" });
    await onayla(t.takip_kodu);

    const satir = await takipKoduylaTakipOku(t.takip_kodu);
    expect(JSON.stringify(satir)).not.toContain("Ayşe");
    const gorunum = takipGorunumuneDonustur(satir);
    expect(gorunum).toMatchObject({ durum: "onaylandi", onaylanabilir: false, toplamKurus: 936000 });
    expect(gorunum.kalemler).toHaveLength(1);
    expect(gorunum.siparis?.durum).toBe("alindi");
    expect(gorunum.siparis?.adimlar.map((a) => a.asama)).toEqual([
      "simdi",
      "sirada",
      "sirada",
      "sirada",
    ]);
  });

  it("taslak ve olmayan kod için boş döner", async () => {
    const taslak = await teklifKur();
    expect(await takipKoduylaTakipOku(taslak.takip_kodu)).toBeNull();
    expect(await takipKoduylaTakipOku("AbCdEfGhIjKlMnOpQrStUv")).toBeNull();
  });
});
