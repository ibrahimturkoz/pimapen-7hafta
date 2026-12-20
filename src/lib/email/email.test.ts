import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SIPARIS_DURUMLARI } from "@/lib/durumlar";
import { gondericiAlanAdiUygunMu } from "./gonderici";
import { htmlKacis, tekSatir } from "./kacis";
import { durumEpostasi, onayEpostasi, teklifEpostasi } from "./sablonlar";

vi.mock("server-only", () => ({}));

const gonderimSahtesi = vi.fn();
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: gonderimSahtesi };
  },
}));

const ortam = { RESEND_API_KEY: "re_test", EMAIL_FROM: "teklif@ornek.com" };
vi.mock("@/lib/env", () => ({ env: () => ortam }));

const { epostaGonder } = await import("./gonder");

const URL_ = "https://teklifusta.ornek.com/takip/AbCdEfGhIjKlMnOpQrStUv";
const ortak = {
  musteriAd: "Şükrü Işıkoğlu",
  atolye: { ad: "Yıldız PVC", telefon: "+90 (532) 000 00 00" },
  takipUrl: URL_,
};

describe("htmlKacis ve tekSatir", () => {
  it("HTML özel karakterlerini kaçışlar", () => {
    expect(htmlKacis(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
  });

  it("satır sonu, kontrol ve yön karakterlerini atar, uzunluğu sınırlar", () => {
    expect(tekSatir("Ali\r\nBcc: x@y.com\u202e\u0007  Veli")).toBe("Ali Bcc: x@y.com Veli");
    expect(tekSatir("a".repeat(500), 10)).toHaveLength(10);
  });
});

describe("şablonlar", () => {
  it("teklif e-postası toplam, geçerlilik ve takip bağlantısı içerir", () => {
    const e = teklifEpostasi({ ...ortak, toplamKurus: 2_574_000, gecerlilikGunu: "2027-01-04" });
    expect(e.konu).toBe("Teklifiniz hazır · Yıldız PVC");
    for (const metin of [e.html, e.metin]) {
      expect(metin).toContain("25.740,00 ₺");
      expect(metin).toContain("4 Ocak 2027");
      expect(metin).toContain(URL_);
      expect(metin).toContain("Merhaba Şükrü Işıkoğlu,");
    }
    expect(e.html).toContain('name="viewport"');
    expect(e.html).toContain('lang="tr"');
    expect(e.html).toContain('href="tel:+905320000000"');
  });

  it("geçerlilik yoksa satırı göstermez", () => {
    const e = teklifEpostasi({ ...ortak, toplamKurus: 100, gecerlilikGunu: null });
    expect(e.metin).not.toContain("Son geçerlilik");
  });

  it("onay e-postası sipariş alındığını söyler", () => {
    const e = onayEpostasi({ ...ortak, toplamKurus: 5_800_000 });
    expect(e.konu).toBe("Siparişiniz alındı · Yıldız PVC");
    expect(e.html).toContain("58.000,00 ₺");
    expect(e.html).toContain("Siparişi takip et");
  });

  it.each(SIPARIS_DURUMLARI)("%s durumu için şablon üretir", (durum) => {
    const e = durumEpostasi({ ...ortak, durum });
    expect(e.konu).toMatch(/^Siparişiniz .+ · Yıldız PVC$/);
    expect(e.html).toContain(URL_);
    expect(e.metin).toContain(URL_);
  });

  it("müşteri ve atölye metnini kaçışlar; konuya satır sonu giremez", () => {
    const e = durumEpostasi({
      musteriAd: `<script>alert(1)</script><img src=x onerror=alert(1)>`,
      atolye: { ad: `Kötü"><a href="https://kotu.example">Atölye\r\nBcc: x@y.com`, telefon: null },
      takipUrl: `https://teklifusta.ornek.com/takip/x"><script>`,
      durum: "hazir",
    });
    expect(e.html).not.toContain("<script>");
    expect(e.html).not.toContain("<img");
    expect(e.html).not.toContain('href="https://kotu.example"');
    expect(e.html).toContain("&lt;script&gt;");
    expect(e.konu).not.toMatch(/[\r\n]/);
    expect(e.html).not.toContain("tel:");
  });
});

describe("gondericiAlanAdiUygunMu", () => {
  it.each([
    ["teklif@ornek.com", true],
    ["TeklifUsta <teklif@bildirim.ornek.com.tr>", true],
    ["onboarding@resend.dev", true],
    ["ibrahim@gmail.com", false],
    ["usta@Hotmail.com", false],
    ["usta@yandex.com.tr", false],
    ["adres-degil", false],
    ["a@yerel", false],
  ])("%s → %s", (gonderen, beklenen) => {
    expect(gondericiAlanAdiUygunMu(gonderen)).toBe(beklenen);
  });
});

describe("epostaGonder", () => {
  const eposta = teklifEpostasi({ ...ortak, toplamKurus: 100, gecerlilikGunu: null });
  const gonderim = { ...eposta, alici: "musteri@ornek.com", tekrarAnahtari: "teklif/1" };
  let hata: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    gonderimSahtesi.mockReset();
    ortam.EMAIL_FROM = "teklif@ornek.com";
    hata = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => hata.mockRestore());

  it("gönderir ve tekrar anahtarını iletir", async () => {
    gonderimSahtesi.mockResolvedValue({ data: { id: "1" }, error: null });
    expect(await epostaGonder(gonderim)).toBe(true);
    expect(gonderimSahtesi).toHaveBeenCalledWith(
      {
        from: "teklif@ornek.com",
        to: "musteri@ornek.com",
        subject: eposta.konu,
        html: eposta.html,
        text: eposta.metin,
      },
      { idempotencyKey: "teklif/1" },
    );
  });

  it("doğrulanamayan gönderici alan adıyla göndermez", async () => {
    ortam.EMAIL_FROM = "usta@gmail.com";
    expect(await epostaGonder(gonderim)).toBe(false);
    expect(gonderimSahtesi).not.toHaveBeenCalled();
  });

  it("geçersiz alıcıya göndermez", async () => {
    expect(await epostaGonder({ ...gonderim, alici: "x@y.com\r\nBcc: z@w.com" })).toBe(false);
    expect(gonderimSahtesi).not.toHaveBeenCalled();
  });

  it("servis hatasında false döner; logda adres ve mesaj yok", async () => {
    gonderimSahtesi.mockResolvedValue({
      data: null,
      error: { name: "validation_error", statusCode: 403, message: "musteri@ornek.com reddedildi" },
    });
    expect(await epostaGonder(gonderim)).toBe(false);
    const log = JSON.stringify(hata.mock.calls);
    expect(log).toContain("validation_error");
    expect(log).not.toContain("musteri@ornek.com");
    expect(log).not.toContain("reddedildi");
  });

  it("ağ hatasında fırlatmaz, ayrıntı loglamaz", async () => {
    gonderimSahtesi.mockRejectedValue(new TypeError("fetch failed musteri@ornek.com"));
    await expect(epostaGonder(gonderim)).resolves.toBe(false);
    expect(JSON.stringify(hata.mock.calls)).not.toContain("musteri@ornek.com");
  });
});
