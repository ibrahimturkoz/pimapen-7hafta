import { describe, expect, it } from "vitest";
import {
  API_CSP,
  icerikGuvenlikPolitikasi,
  nonceUret,
  ORTAK_GUVENLIK_BASLIKLARI,
} from "./basliklar";

function yonergeler(csp: string): Map<string, string> {
  return new Map(
    csp.split("; ").map((y): [string, string] => {
      const [ad = "", ...degerler] = y.split(" ");
      return [ad, degerler.join(" ")];
    }),
  );
}

describe("icerikGuvenlikPolitikasi", () => {
  it("üretimde nonce varken satır içi betik ve eval izni vermez", () => {
    const csp = yonergeler(icerikGuvenlikPolitikasi({ nonce: "abc123", gelistirme: false }));
    expect(csp.get("script-src")).toBe("'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp.get("style-src")).toBe("'self' 'nonce-abc123'");
    for (const deger of csp.values()) {
      expect(deger).not.toContain("unsafe-inline");
      expect(deger).not.toContain("unsafe-eval");
    }
  });

  it("gömülmeyi, eklentiyi, base ve dış form hedefini engeller", () => {
    for (const nonce of ["abc123", undefined]) {
      const csp = yonergeler(icerikGuvenlikPolitikasi({ nonce, gelistirme: false }));
      expect(csp.get("frame-ancestors")).toBe("'none'");
      expect(csp.get("object-src")).toBe("'none'");
      expect(csp.get("base-uri")).toBe("'none'");
      expect(csp.get("form-action")).toBe("'self'");
      expect(csp.get("default-src")).toBe("'self'");
      expect(csp.get("connect-src")).toBe("'self'");
    }
  });

  it("dış kaynağa izin vermez", () => {
    const csp = icerikGuvenlikPolitikasi({ nonce: "abc123", gelistirme: false });
    expect(csp).not.toMatch(/https?:|\*/);
  });

  it("eval yalnız geliştirmede", () => {
    const gelistirme = yonergeler(icerikGuvenlikPolitikasi({ nonce: "n", gelistirme: true }));
    expect(gelistirme.get("script-src")).toContain("'unsafe-eval'");
    const statik = yonergeler(icerikGuvenlikPolitikasi({ gelistirme: false }));
    expect(statik.get("script-src")).toBe("'self' 'unsafe-inline'");
  });
});

describe("nonceUret", () => {
  it("her çağrıda farklı, 128 bit, base64", () => {
    const nonceler = new Set(Array.from({ length: 100 }, nonceUret));
    expect(nonceler.size).toBe(100);
    for (const n of nonceler) {
      expect(n).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    }
  });
});

describe("ortak başlıklar", () => {
  it("HSTS en az bir yıl, nosniff, gömülme yok", () => {
    const basliklar = new Map(ORTAK_GUVENLIK_BASLIKLARI.map((b) => [b.key, b.value]));
    const hsts = /max-age=(\d+)/.exec(basliklar.get("Strict-Transport-Security") ?? "");
    expect(Number(hsts?.[1])).toBeGreaterThanOrEqual(31_536_000);
    expect(basliklar.get("X-Content-Type-Options")).toBe("nosniff");
    expect(basliklar.get("X-Frame-Options")).toBe("DENY");
    expect(basliklar.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("API yanıtı hiçbir kaynak yüklemez", () => {
    expect(yonergeler(API_CSP).get("default-src")).toBe("'none'");
    expect(yonergeler(API_CSP).get("frame-ancestors")).toBe("'none'");
  });
});
