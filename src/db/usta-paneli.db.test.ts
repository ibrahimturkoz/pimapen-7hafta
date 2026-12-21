import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { AtolyeOturumu } from "@/lib/auth/sunucu";
import { SIPARIS_DURUMLARI, siparisGecisiGecerliMi, type SiparisDurumu } from "@/lib/durumlar";

// Gerçek Supabase projesine karşı çalışır: npm run test:db
// Geçici iki atölye, üç kullanıcı, teklif ve siparişler oluşturur; sonunda siler.

vi.mock("server-only", () => ({}));
const { siparisDetayiOku, siparisleriListele, teklifleriListele } =
  await import("@/lib/panel/sorgular");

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
  const atolye = kontrol(
    await admin
      .from("atolyeler")
      .insert({ ad: `Panel Test ${harf}`, slug: `panel-${harf}-${ek}` })
      .select("id")
      .single(),
  );
  atolyeler.push(atolye.id);
  const urun = kontrol(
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
  return { id: atolye.id as string, urunId: urun.id as string };
}

async function kullaniciKur(harf: string, atolyeId: string | null) {
  const eposta = `panel-${harf}-${ek}@example.com`;
  const sifre = `${randomBytes(18).toString("base64url")}Aa1`;
  const olusan = await admin.auth.admin.createUser({
    email: eposta,
    password: sifre,
    email_confirm: true,
  });
  if (olusan.error) throw new Error(olusan.error.message);
  kullanicilar.push(olusan.data.user.id);
  if (atolyeId) {
    kontrol(
      await admin
        .from("uyeler")
        .insert({ atolye_id: atolyeId, kullanici_id: olusan.data.user.id, rol: "calisan" })
        .select("atolye_id"),
    );
  }
  const istemci = createClient(url!, publishableKey!, istemciAyari);
  const giris = await istemci.auth.signInWithPassword({ email: eposta, password: sifre });
  if (giris.error) throw new Error(giris.error.message);
  return { id: olusan.data.user.id, db: istemci };
}

// Her sipariş ayrı teklife bağlıdır (teklif_id benzersiz). Eklemede geçiş denetimi yok.
async function siparislerKur(atolyeId: string, durumlar: SiparisDurumu[]) {
  const teklifler = kontrol(
    await admin
      .from("teklifler")
      .insert(
        durumlar.map((_, i) => ({
          atolye_id: atolyeId,
          durum: "onaylandi",
          musteri_ad: `Müşteri ${i + 1}`,
          toplam_kurus: 100000 + i,
        })),
      )
      .select("id"),
  ) as { id: string }[];
  return kontrol(
    await admin
      .from("siparisler")
      .insert(
        durumlar.map((durum, i) => ({ atolye_id: atolyeId, teklif_id: teklifler[i]!.id, durum })),
      )
      .select("id, durum, teklif_id"),
  ) as { id: string; durum: SiparisDurumu; teklif_id: string }[];
}

let A: { id: string; urunId: string };
let B: { id: string; urunId: string };
let ustaA: { id: string; db: SupabaseClient };
let ustaB: { id: string; db: SupabaseClient };
let uyeliksiz: { id: string; db: SupabaseClient };

const oturum = (db: SupabaseClient, atolyeId: string) =>
  ({ db, atolye: { id: atolyeId } }) as unknown as AtolyeOturumu;

beforeAll(async () => {
  A = await atolyeKur("a");
  B = await atolyeKur("b");
  ustaA = await kullaniciKur("a", A.id);
  ustaB = await kullaniciKur("b", B.id);
  uyeliksiz = await kullaniciKur("x", null);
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

describe("usta girişi", () => {
  it("açık kayıt kapalı", async () => {
    const { data, error } = await anonim.auth.signUp({
      email: `kayit-${ek}@example.com`,
      password: `${randomBytes(18).toString("base64url")}Aa1`,
    });
    expect(error?.code).toBe("signup_disabled");
    expect(data.user).toBeNull();
  });
});

describe("sipariş durum geçişi (veritabanı)", () => {
  it("25 geçişin tamamı SIPARIS_GECISLERI ile aynı; yalnız izinliler yazılır", async () => {
    const ciftler = SIPARIS_DURUMLARI.flatMap((onceki) =>
      SIPARIS_DURUMLARI.map((yeni) => ({ onceki, yeni })),
    );
    const siparisler = await siparislerKur(
      A.id,
      ciftler.map((c) => c.onceki),
    );

    const sonuclar = await Promise.all(
      ciftler.map(async ({ onceki, yeni }, i) => {
        const { data, error } = await ustaA.db
          .from("siparisler")
          .update({ durum: yeni })
          .eq("id", siparisler[i]!.id)
          .select("durum");
        return { onceki, yeni, yazildi: !error && data?.length === 1, hata: error?.code ?? null };
      }),
    );

    for (const s of sonuclar) {
      const izinli = siparisGecisiGecerliMi(s.onceki, s.yeni);
      // Aynı duruma "geçiş" değişiklik değildir; tetikleyici sessizce geçirir.
      if (s.onceki === s.yeni) {
        expect(s, `${s.onceki} > ${s.yeni}`).toMatchObject({ yazildi: true, hata: null });
      } else if (izinli) {
        expect(s, `${s.onceki} > ${s.yeni}`).toMatchObject({ yazildi: true, hata: null });
      } else {
        expect(s, `${s.onceki} > ${s.yeni}`).toMatchObject({ yazildi: false, hata: "23514" });
      }
    }

    const sonDurumlar = kontrol(
      await admin
        .from("siparisler")
        .select("id, durum")
        .in(
          "id",
          siparisler.map((s) => s.id),
        ),
    ) as { id: string; durum: string }[];
    const durumu = new Map(sonDurumlar.map((s) => [s.id, s.durum]));
    ciftler.forEach(({ onceki, yeni }, i) => {
      const beklenen = siparisGecisiGecerliMi(onceki, yeni) ? yeni : onceki;
      expect(durumu.get(siparisler[i]!.id)).toBe(beklenen);
    });
  });

  it("secret key de geçersiz geçişi yapamaz", async () => {
    const [s] = await siparislerKur(A.id, ["teslim_edildi"]);
    const { error } = await admin.from("siparisler").update({ durum: "alindi" }).eq("id", s!.id);
    expect(error?.code).toBe("23514");
  });

  it("durum değişikliği geçmişe değiştiren kullanıcıyla yazılır", async () => {
    const [s] = await siparislerKur(A.id, ["alindi"]);
    kontrol(
      await ustaA.db.from("siparisler").update({ durum: "uretimde" }).eq("id", s!.id).select("id"),
    );
    const gecmis = kontrol(
      await admin
        .from("durum_gecmisi")
        .select("onceki_durum, yeni_durum, degistiren_id")
        .eq("siparis_id", s!.id)
        .order("id"),
    );
    expect(gecmis).toEqual([
      { onceki_durum: null, yeni_durum: "alindi", degistiren_id: null },
      { onceki_durum: "alindi", yeni_durum: "uretimde", degistiren_id: ustaA.id },
    ]);
  });

  it("başka atölyenin ustası siparişi göremez ve değiştiremez", async () => {
    const [s] = await siparislerKur(A.id, ["alindi"]);
    const okuma = await ustaB.db.from("siparisler").select("id").eq("id", s!.id);
    expect(okuma.data).toEqual([]);
    const yazma = await ustaB.db
      .from("siparisler")
      .update({ durum: "iptal" })
      .eq("id", s!.id)
      .select("id");
    expect(yazma.data).toEqual([]);
    const satir = kontrol(await admin.from("siparisler").select("durum").eq("id", s!.id).single());
    expect(satir.durum).toBe("alindi");
  });

  it("atölyesi olmayan kullanıcı hiçbir teklif ya da sipariş görmez", async () => {
    await siparislerKur(A.id, ["alindi"]);
    const teklifler = await uyeliksiz.db.from("teklifler").select("id");
    const siparisler = await uyeliksiz.db.from("siparisler").select("id");
    expect(teklifler.data).toEqual([]);
    expect(siparisler.data).toEqual([]);
  });
});

describe("panel sorguları", () => {
  it("sayfa başına 20 kayıt; sonraki sayfa doğru anlaşılır; filtre çalışır", async () => {
    const siparisler = await siparislerKur(B.id, [
      ...Array<SiparisDurumu>(22).fill("alindi"),
      ...Array<SiparisDurumu>(3).fill("hazir"),
    ]);
    expect(siparisler).toHaveLength(25);

    const s1 = await siparisleriListele(oturum(ustaB.db, B.id), { durum: null, sayfa: 1 });
    const s2 = await siparisleriListele(oturum(ustaB.db, B.id), { durum: null, sayfa: 2 });
    expect(s1.kayitlar).toHaveLength(20);
    expect(s1.sonrakiVar).toBe(true);
    expect(s2.kayitlar).toHaveLength(5);
    expect(s2.sonrakiVar).toBe(false);
    const hepsi = new Set([...s1.kayitlar, ...s2.kayitlar].map((s) => s.id));
    expect(hepsi.size).toBe(25);

    const hazir = await siparisleriListele(oturum(ustaB.db, B.id), { durum: "hazir", sayfa: 1 });
    expect(hazir.kayitlar.map((s) => s.durum)).toEqual(["hazir", "hazir", "hazir"]);

    const t1 = await teklifleriListele(oturum(ustaB.db, B.id), { durum: "onaylandi", sayfa: 1 });
    expect(t1.kayitlar).toHaveLength(20);
    expect(t1.kayitlar.every((t) => t.siparisId !== null)).toBe(true);
    const taslak = await teklifleriListele(oturum(ustaB.db, B.id), { durum: "taslak", sayfa: 1 });
    expect(taslak).toEqual({ kayitlar: [], sonrakiVar: false });
  });

  it("başka atölyenin kimliği verilse de RLS boş döndürür", async () => {
    const liste = await siparisleriListele(oturum(ustaA.db, B.id), { durum: null, sayfa: 1 });
    expect(liste).toEqual({ kayitlar: [], sonrakiVar: false });
    const [s] = await siparislerKur(B.id, ["alindi"]);
    expect(await siparisDetayiOku(oturum(ustaA.db, B.id), s!.id)).toBeNull();
  });

  it("sipariş detayı kalemler ve durum geçmişiyle tek sorguda gelir", async () => {
    const [s] = await siparislerKur(A.id, ["alindi"]);
    kontrol(
      await admin
        .from("teklif_kalemleri")
        .insert({
          atolye_id: A.id,
          teklif_id: s!.teklif_id,
          urun_tipi_id: A.urunId,
          genislik_mm: 1200,
          yukseklik_mm: 1500,
          adet: 2,
          birim_fiyat_kurus: 50000,
          tutar_kurus: 100000,
        })
        .select("id"),
    );
    kontrol(
      await ustaA.db.from("siparisler").update({ durum: "uretimde" }).eq("id", s!.id).select("id"),
    );

    const detay = await siparisDetayiOku(oturum(ustaA.db, A.id), s!.id);
    expect(detay).toMatchObject({
      durum: "uretimde",
      sonrakiDurumlar: ["hazir", "iptal"],
      kalemler: [{ urunAdi: "PVC pencere", genislikMm: 1200, yukseklikMm: 1500, adet: 2 }],
    });
    expect(detay?.gecmis.map((g) => g.yeni)).toEqual(["alindi", "uretimde"]);
  });
});
