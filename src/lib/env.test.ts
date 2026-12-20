import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { parseEnv } = await import("./env");

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "https://ornek.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SECRET_KEY: "sb_secret_test",
  GOOGLE_API_KEY: "google-test",
  RESEND_API_KEY: "re_test",
  EMAIL_FROM: "teklif@ornek.com",
  SITE_URL: "https://teklifusta.ornek.com",
};

describe("parseEnv", () => {
  it("geçerli değişkenleri kabul eder", () => {
    expect(parseEnv(valid)).toEqual(valid);
  });

  it("eksik alanı adıyla bildirir, değeri sızdırmaz", () => {
    expect(() => parseEnv({ ...valid, SUPABASE_SECRET_KEY: undefined })).toThrow(
      "SUPABASE_SECRET_KEY",
    );
    expect(() => parseEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "gizli-deger" })).toThrow(
      /^(?!.*gizli-deger).*NEXT_PUBLIC_SUPABASE_URL/,
    );
  });
});
