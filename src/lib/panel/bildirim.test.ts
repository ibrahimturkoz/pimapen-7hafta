import { describe, expect, it, vi } from "vitest";
import type { Gonderim } from "@/lib/email";
import type { DurumBildirimBagimliliklari } from "./bildirim";

vi.mock("server-only", () => ({}));

const { durumuBildir } = await import("./bildirim");

const SIPARIS = "00000000-0000-4000-8000-000000000005";
const KOD = "AbCdEfGhIjKlMnOpQrStUv";

const satir = {
  id: SIPARIS,
  teklifler: { takip_kodu: KOD, musteri_ad: "Ali Veli", musteri_eposta: "ali@ornek.com" },
  atolyeler: { ad: "Yıldız PVC", telefon: null },
};

function bagimliliklar() {
  return {
    gonder: vi.fn<DurumBildirimBagimliliklari["gonder"]>(async () => true),
    baglanti: (kod: string) => `https://teklifusta.ornek.com/takip/${kod}`,
  } satisfies DurumBildirimBagimliliklari;
}

describe("durumuBildir", () => {
  it("güncellenen siparişin müşterisine yeni durumu gönderir", async () => {
    const b = bagimliliklar();
    expect(await durumuBildir(satir, "hazir", b)).toBe(true);
    const gonderim = b.gonder.mock.calls[0]?.[0] as Gonderim;
    expect(gonderim.alici).toBe("ali@ornek.com");
    expect(gonderim.konu).toBe("Siparişiniz teslime hazır · Yıldız PVC");
    expect(gonderim.tekrarAnahtari).toBe(`durum/${SIPARIS}/hazir`);
    expect(gonderim.html).toContain(`/takip/${KOD}`);
  });

  it("e-postasız ya da teklifsiz siparişte göndermez", async () => {
    const b = bagimliliklar();
    const eposta = { ...satir, teklifler: { ...satir.teklifler, musteri_eposta: null } };
    expect(await durumuBildir(eposta, "uretimde", b)).toBe(false);
    expect(await durumuBildir({ ...satir, teklifler: null }, "uretimde", b)).toBe(false);
    expect(b.gonder).not.toHaveBeenCalled();
  });

  it("bozuk satırda fırlatmaz, göndermez", async () => {
    const hata = vi.spyOn(console, "error").mockImplementation(() => {});
    const b = bagimliliklar();
    await expect(durumuBildir({ id: SIPARIS }, "iptal", b)).resolves.toBe(false);
    await expect(durumuBildir(undefined, "iptal", b)).resolves.toBe(false);
    expect(b.gonder).not.toHaveBeenCalled();
    hata.mockRestore();
  });
});
