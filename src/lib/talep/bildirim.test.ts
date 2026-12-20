import { describe, expect, it, vi } from "vitest";
import type { Gonderim } from "@/lib/email";
import type { BildirimBagimliliklari } from "./bildirim";

vi.mock("server-only", () => ({}));

const { musteriyeBildir } = await import("./bildirim");

const KOD = "AbCdEfGhIjKlMnOpQrStUv";
const TEKLIF = "00000000-0000-4000-8000-000000000010";

const satir = {
  id: TEKLIF,
  musteri_ad: "Gülşen İğdeli",
  musteri_eposta: "gulsen@ornek.com",
  toplam_kurus: 2_574_000,
  gecerlilik_tarihi: "2027-01-04",
  atolyeler: { ad: "Yıldız PVC", telefon: "0532 000 00 00" },
};

function bagimliliklar(ek: Pick<Partial<BildirimBagimliliklari>, "oku"> = {}) {
  return {
    oku: vi.fn<BildirimBagimliliklari["oku"]>(ek.oku ?? (async () => satir)),
    gonder: vi.fn<BildirimBagimliliklari["gonder"]>(async () => true),
    baglanti: (kod: string) => `https://teklifusta.ornek.com/takip/${kod}`,
  } satisfies BildirimBagimliliklari;
}

describe("musteriyeBildir", () => {
  it.each(["teklif", "onay"] as const)(
    "%s: alıcıyı kayıttan okur, tek anahtarla gönderir",
    async (tur) => {
      const b = bagimliliklar();
      expect(await musteriyeBildir(tur, KOD, b)).toBe(true);
      expect(b.oku).toHaveBeenCalledWith(KOD);
      const gonderim = b.gonder.mock.calls[0]?.[0] as Gonderim;
      expect(gonderim.alici).toBe("gulsen@ornek.com");
      expect(gonderim.tekrarAnahtari).toBe(`${tur}/${TEKLIF}`);
      expect(gonderim.html).toContain(`/takip/${KOD}`);
      expect(gonderim.metin).toContain("25.740,00 ₺");
    },
  );

  it("müşteri e-posta vermediyse göndermez", async () => {
    const b = bagimliliklar({ oku: async () => ({ ...satir, musteri_eposta: null }) });
    expect(await musteriyeBildir("teklif", KOD, b)).toBe(false);
    expect(b.gonder).not.toHaveBeenCalled();
  });

  it("kayıt yoksa ya da bozuksa göndermez", async () => {
    const yok = bagimliliklar({ oku: async () => null });
    expect(await musteriyeBildir("onay", KOD, yok)).toBe(false);
    expect(yok.gonder).not.toHaveBeenCalled();

    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    const bozuk = bagimliliklar({ oku: async () => ({ ...satir, toplam_kurus: -1 }) });
    expect(await musteriyeBildir("onay", KOD, bozuk)).toBe(false);
    expect(bozuk.gonder).not.toHaveBeenCalled();
    hata.mockRestore();
  });

  it("DB hatasında fırlatmaz; logda kod ve kişisel veri yok", async () => {
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    const b = bagimliliklar({
      oku: async () => {
        throw new Error(`gizli ${KOD} gulsen@ornek.com`);
      },
    });
    await expect(musteriyeBildir("teklif", KOD, b)).resolves.toBe(false);
    const log = JSON.stringify(hata.mock.calls);
    expect(log).not.toContain(KOD);
    expect(log).not.toContain("gulsen@ornek.com");
    hata.mockRestore();
  });
});
