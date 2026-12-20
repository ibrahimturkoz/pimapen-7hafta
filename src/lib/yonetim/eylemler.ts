"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eylemYetkisi, type AtolyeOturumu } from "@/lib/auth/sunucu";
import { MAX_KURAL_SAYISI } from "@/lib/pricing";
import {
  KURAL_ALANLARI,
  MAX_URUN,
  URUN_ALANLARI,
  aktiflikSemasi,
  alanHatalari,
  formDegerleri,
  idSemasi,
  kodUret,
  kuralSemasi,
  urunSemasi,
  type FormDurumu,
} from "./sema";

const LISTE_YOLU = "/panel/urunler";
const DUZELT = "İşaretli alanları düzeltip tekrar kaydedin.";
const KAYDEDILEMEDI = "Kaydedilemedi. Birazdan tekrar deneyin.";

type Yetki = { yetki: AtolyeOturumu } | { hata: string };

// Yazma RLS'te de yalnız sahibe açık; burada kullanıcıya anlaşılır mesaj için ayrıca denetlenir.
async function sahipYetkisi(): Promise<Yetki> {
  const yetki = await eylemYetkisi();
  if (!yetki) return { hata: "Oturumunuz kapanmış. Sayfayı yenileyip yeniden giriş yapın." };
  if (yetki.atolye.rol !== "sahip") {
    return { hata: "Ürün ve fiyatları yalnız atölye sahibi değiştirebilir." };
  }
  return { yetki };
}

function istegeBagliId(form: FormData, alan: string): string | null | undefined {
  const deger = form.get(alan);
  if (deger === null || deger === "") return null;
  const id = idSemasi.safeParse(deger);
  return id.success ? id.data : undefined;
}

export async function urunKaydet(_onceki: FormDurumu, form: FormData): Promise<FormDurumu> {
  const degerler = formDegerleri(form, URUN_ALANLARI);
  const y = await sahipYetkisi();
  if ("hata" in y) return { hata: y.hata, degerler };
  const { db, atolye } = y.yetki;

  const urunId = istegeBagliId(form, "urunId");
  if (urunId === undefined) return { hata: "İstek geçersiz. Sayfayı yenileyip tekrar deneyin." };

  const girdi = urunSemasi.safeParse(degerler);
  if (!girdi.success) {
    return { hata: DUZELT, alanHatalari: alanHatalari(girdi.error), degerler };
  }
  const u = girdi.data;
  const satir = {
    ad: u.ad,
    aciklama: u.aciklama,
    min_genislik_mm: u.minGenislikMm,
    max_genislik_mm: u.maxGenislikMm,
    min_yukseklik_mm: u.minYukseklikMm,
    max_yukseklik_mm: u.maxYukseklikMm,
  };

  if (urunId) {
    const { data, error } = await db
      .from("urun_tipleri")
      .update(satir)
      .eq("id", urunId)
      .eq("atolye_id", atolye.id)
      .select("id");
    if (error) {
      console.error("urun_guncelle", error.code);
      return { hata: KAYDEDILEMEDI, degerler };
    }
    if (!data || data.length === 0) {
      return { hata: "Ürün bulunamadı. Ürün listesine dönüp tekrar açın.", degerler };
    }
    revalidatePath(LISTE_YOLU);
    revalidatePath(`${LISTE_YOLU}/${urunId}`);
    return { tamam: "Ürün bilgileri kaydedildi.", degerler };
  }

  const kod = kodUret(u.ad);
  if (!kod) {
    return {
      hata: DUZELT,
      alanHatalari: { ad: "Adda en az iki harf ya da rakam olsun." },
      degerler,
    };
  }

  const sayim = await db
    .from("urun_tipleri")
    .select("id", { count: "exact", head: true })
    .eq("atolye_id", atolye.id);
  if (sayim.error) {
    console.error("urun_say", sayim.error.code);
    return { hata: KAYDEDILEMEDI, degerler };
  }
  if ((sayim.count ?? 0) >= MAX_URUN) {
    return {
      hata: `En fazla ${MAX_URUN} ürün eklenebilir. Yeni ürün yerine kullanmadığınız bir ürünü düzenleyin.`,
      degerler,
    };
  }

  const { data, error } = await db
    .from("urun_tipleri")
    .insert({ ...satir, atolye_id: atolye.id, kod })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") {
      return {
        hata: DUZELT,
        alanHatalari: { ad: "Bu ada çok benzeyen bir ürün zaten var. Adı farklılaştırın." },
        degerler,
      };
    }
    console.error("urun_ekle", error.code);
    return { hata: KAYDEDILEMEDI, degerler };
  }

  revalidatePath(LISTE_YOLU);
  redirect(`${LISTE_YOLU}/${data.id}`);
}

export async function kuralKaydet(_onceki: FormDurumu, form: FormData): Promise<FormDurumu> {
  const degerler = formDegerleri(form, KURAL_ALANLARI);
  const y = await sahipYetkisi();
  if ("hata" in y) return { hata: y.hata, degerler };
  const { db, atolye } = y.yetki;

  const urunId = istegeBagliId(form, "urunId");
  const kuralId = istegeBagliId(form, "kuralId");
  if (!urunId || kuralId === undefined) {
    return { hata: "İstek geçersiz. Sayfayı yenileyip tekrar deneyin." };
  }

  const girdi = kuralSemasi.safeParse({ ...degerler, zorunlu: form.get("zorunlu") });
  if (!girdi.success) {
    return { hata: DUZELT, alanHatalari: alanHatalari(girdi.error), degerler };
  }
  const k = girdi.data;
  const satir = {
    ad: k.ad,
    hesap_turu: k.hesapTuru,
    birim_fiyat_kurus: k.birimFiyat,
    zorunlu: k.zorunlu,
  };
  const urunYolu = `${LISTE_YOLU}/${urunId}`;

  // Kayıtlı teklif kalemleri fiyatı kendinde tutar; kural değişikliği yalnız yeni teklifleri etkiler.
  if (kuralId) {
    const { data, error } = await db
      .from("fiyat_kurallari")
      .update(satir)
      .eq("id", kuralId)
      .eq("urun_tipi_id", urunId)
      .eq("atolye_id", atolye.id)
      .select("id");
    if (error) {
      console.error("kural_guncelle", error.code);
      return { hata: KAYDEDILEMEDI, degerler };
    }
    if (!data || data.length === 0) {
      return { hata: "Fiyat kuralı bulunamadı. Sayfayı yenileyip tekrar deneyin.", degerler };
    }
    revalidatePath(LISTE_YOLU);
    revalidatePath(urunYolu);
    return {
      tamam: `"${k.ad}" kaydedildi. Yeni fiyat bundan sonraki tekliflerde geçerli.`,
      degerler,
    };
  }

  const kod = kodUret(k.ad);
  if (!kod) {
    return {
      hata: DUZELT,
      alanHatalari: { ad: "Adda en az iki harf ya da rakam olsun." },
      degerler,
    };
  }

  const sayim = await db
    .from("fiyat_kurallari")
    .select("id", { count: "exact", head: true })
    .eq("urun_tipi_id", urunId)
    .eq("atolye_id", atolye.id);
  if (sayim.error) {
    console.error("kural_say", sayim.error.code);
    return { hata: KAYDEDILEMEDI, degerler };
  }
  if ((sayim.count ?? 0) >= MAX_KURAL_SAYISI) {
    return {
      hata: `Bir üründe en fazla ${MAX_KURAL_SAYISI} fiyat kuralı olabilir. Var olan bir kuralı düzenleyin.`,
      degerler,
    };
  }

  // (urun_tipi_id, atolye_id) yabancı anahtarı başka atölyenin ürününe kural eklemeyi de engeller.
  const { error } = await db.from("fiyat_kurallari").insert({
    ...satir,
    atolye_id: atolye.id,
    urun_tipi_id: urunId,
    kod,
  });
  if (error) {
    if (error.code === "23505") {
      return {
        hata: DUZELT,
        alanHatalari: { ad: "Bu üründe bu ada çok benzeyen bir kural var. Adı farklılaştırın." },
        degerler,
      };
    }
    if (error.code === "23503") {
      return { hata: "Ürün bulunamadı. Ürün listesine dönüp tekrar açın.", degerler };
    }
    console.error("kural_ekle", error.code);
    return { hata: KAYDEDILEMEDI, degerler };
  }

  revalidatePath(LISTE_YOLU);
  revalidatePath(urunYolu);
  return { tamam: `"${k.ad}" eklendi.` };
}

export async function aktifligiDegistir(_onceki: FormDurumu, form: FormData): Promise<FormDurumu> {
  const y = await sahipYetkisi();
  if ("hata" in y) return { hata: y.hata };
  const { db, atolye } = y.yetki;

  const girdi = aktiflikSemasi.safeParse({
    tur: form.get("tur"),
    id: form.get("id"),
    aktif: form.get("aktif"),
    onay: form.get("onay"),
  });
  if (!girdi.success) return { hata: "İstek geçersiz. Sayfayı yenileyip tekrar deneyin." };
  const { tur, id, aktif, onay } = girdi.data;
  if (!aktif && onay !== "evet") {
    return { hata: "Pasifleştirmek için onay kutusunu işaretleyip tekrar deneyin." };
  }

  const tablo = tur === "urun" ? "urun_tipleri" : "fiyat_kurallari";
  const { data, error } = await db
    .from(tablo)
    .update({ aktif })
    .eq("id", id)
    .eq("atolye_id", atolye.id)
    .select(tur === "urun" ? "urun_tipi_id:id" : "urun_tipi_id");
  if (error) {
    console.error("aktiflik", error.code);
    return { hata: KAYDEDILEMEDI };
  }
  const satir = (data as { urun_tipi_id: string }[] | null)?.[0];
  if (!satir) return { hata: "Kayıt bulunamadı. Sayfayı yenileyip tekrar deneyin." };

  revalidatePath(LISTE_YOLU);
  revalidatePath(`${LISTE_YOLU}/${satir.urun_tipi_id}`);
  const ad = tur === "urun" ? "Ürün" : "Fiyat kuralı";
  return {
    tamam: aktif
      ? `${ad} yeniden etkin; yeni tekliflerde kullanılır.`
      : `${ad} pasifleştirildi; yeni tekliflerde kullanılmaz. Eski teklifler değişmez.`,
  };
}
