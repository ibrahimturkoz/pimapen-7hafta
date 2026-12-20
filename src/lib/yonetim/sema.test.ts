import { describe, expect, it } from "vitest";
import { alanHatalari, aktiflikSemasi, kodUret, kuralSemasi, urunSemasi } from "./sema";

describe("kodUret", () => {
  it.each([
    ["PVC pencere (pimapen)", "pvc_pencere_pimapen"],
    ["Açılır kanat", "acilir_kanat"],
    ["İç kapı ŞÖNİL Ğ Ü", "ic_kapi_sonil_g_u"],
    ["Café  vitrin", "cafe_vitrin"],
    ["  --Duşakabin--  ", "dusakabin"],
    ["m² fiyatı", "m2_fiyati"],
  ])("%j → %j", (ad, kod) => {
    expect(kodUret(ad)).toBe(kod);
  });

  it("veritabanı biçimine uyar ve 40 karakteri aşmaz", () => {
    const kod = kodUret("Çok uzun bir ürün adı ".repeat(5));
    expect(kod).toMatch(/^[a-z0-9_]{2,40}$/);
    expect(kod?.endsWith("_")).toBe(false);
  });

  it("harf ya da rakam yoksa null", () => {
    expect(kodUret("!!")).toBeNull();
    expect(kodUret("ş")).toBeNull();
  });
});

const urun = {
  ad: "Duşakabin",
  aciklama: "",
  minGenislikMm: "600",
  maxGenislikMm: "2000",
  minYukseklikMm: "1800",
  maxYukseklikMm: "2200",
};

describe("urunSemasi", () => {
  it("geçerli ürünü sayılara çevirir; boş açıklama null", () => {
    expect(urunSemasi.parse(urun)).toEqual({
      ad: "Duşakabin",
      aciklama: null,
      minGenislikMm: 600,
      maxGenislikMm: 2000,
      minYukseklikMm: 1800,
      maxYukseklikMm: 2200,
    });
  });

  it("alan hataları çözüm söyleyen mesajla alana bağlanır", () => {
    const sonuc = urunSemasi.safeParse({
      ...urun,
      ad: "D",
      minGenislikMm: "60,5",
      maxYukseklikMm: "abc",
    });
    expect(sonuc.success).toBe(false);
    const hatalar = alanHatalari(sonuc.error!);
    expect(hatalar.ad).toMatch(/en az 2/);
    expect(hatalar.minGenislikMm).toMatch(/milimetre/);
    expect(hatalar.maxYukseklikMm).toMatch(/milimetre/);
  });

  it("en küçük ölçü en büyükten büyük olamaz", () => {
    const sonuc = urunSemasi.safeParse({ ...urun, minGenislikMm: "3000" });
    expect(alanHatalari(sonuc.error!).maxGenislikMm).toMatch(/az olamaz/);
  });

  it("ölçü 1–20.000 mm aralığında", () => {
    for (const deger of ["0", "-5", "20001"]) {
      expect(urunSemasi.safeParse({ ...urun, maxGenislikMm: deger }).success).toBe(false);
    }
  });
});

describe("kuralSemasi", () => {
  const kural = {
    ad: "Duşakabin m² fiyatı",
    hesapTuru: "m2",
    birimFiyat: "4.500,00",
    zorunlu: "evet",
  };

  it("TL'yi kuruşa çevirir, onay kutusunu boolean yapar", () => {
    expect(kuralSemasi.parse(kural)).toEqual({
      ad: "Duşakabin m² fiyatı",
      hesapTuru: "m2",
      birimFiyat: 450000,
      zorunlu: true,
    });
    expect(kuralSemasi.parse({ ...kural, zorunlu: null }).zorunlu).toBe(false);
  });

  it("bozuk fiyat ve bilinmeyen hesap türü reddedilir", () => {
    const sonuc = kuralSemasi.safeParse({ ...kural, birimFiyat: "4,555", hesapTuru: "kg" });
    const hatalar = alanHatalari(sonuc.error!);
    expect(hatalar.birimFiyat).toMatch(/Örnek: 1\.250,50/);
    expect(hatalar.hesapTuru).toMatch(/seçin/);
  });

  it("istemciden gelen kod, atölye ya da fazla alan şemaya girmez", () => {
    const sonuc = kuralSemasi.parse({ ...kural, kod: "x", atolyeId: "y", birimFiyatKurus: 1 });
    expect(Object.keys(sonuc).sort()).toEqual(["ad", "birimFiyat", "hesapTuru", "zorunlu"]);
  });
});

describe("aktiflikSemasi", () => {
  it("yalnız tanınan tür ve uuid", () => {
    const id = "00000000-0000-4000-8000-000000000101";
    expect(aktiflikSemasi.parse({ tur: "urun", id, aktif: "hayir", onay: "evet" })).toEqual({
      tur: "urun",
      id,
      aktif: false,
      onay: "evet",
    });
    expect(aktiflikSemasi.safeParse({ tur: "atolye", id, aktif: "evet", onay: null }).success).toBe(
      false,
    );
    expect(
      aktiflikSemasi.safeParse({ tur: "urun", id: "1", aktif: "evet", onay: null }).success,
    ).toBe(false);
  });
});
