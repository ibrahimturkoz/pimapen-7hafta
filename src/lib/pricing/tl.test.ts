import { describe, expect, it } from "vitest";
import { kurustanTlMetni, MAX_TUTAR_KURUS, tlMetnindenKurus } from "./index";

describe("tlMetnindenKurus", () => {
  it.each([
    ["0", 0],
    ["5200", 520000],
    ["5.200", 520000],
    ["5200,5", 520050],
    ["5200,50", 520050],
    ["5.200,50", 520050],
    ["1.250.000,05", 125000005],
    ["1250.5", 125050],
    ["1250.05", 125005],
    ["1.25", 125],
    ["0,01", 1],
    [" 1 250,00 ₺ ", 125000],
    ["1250 TL", 125000],
    ["1250tl", 125000],
    ["1000000000", MAX_TUTAR_KURUS],
  ])("%j → %d kuruş", (metin, kurus) => {
    expect(tlMetnindenKurus(metin)).toBe(kurus);
  });

  it.each([
    "",
    " ",
    "-5",
    "5,555",
    "5.5.5",
    "5,5,5",
    "1.2345,00",
    "12.34.567",
    "abc",
    "1e3",
    "0x10",
    "Infinity",
    "NaN",
    ",50",
    "5,",
    "1000000000,01",
    "99999999999999",
    "1".repeat(30),
  ])("%j reddedilir", (metin) => {
    expect(tlMetnindenKurus(metin)).toBeNull();
  });

  it("ondalık sayı hatası yok: 0,1 + 0,2 gibi değerler tam kuruş", () => {
    expect(tlMetnindenKurus("0,10")).toBe(10);
    expect(tlMetnindenKurus("0,29")).toBe(29);
    expect(tlMetnindenKurus("1.234.567,89")).toBe(123456789);
  });

  it("form değeri geri okunduğunda aynı kuruş", () => {
    for (const kurus of [0, 1, 99, 100, 520050, 125000005, MAX_TUTAR_KURUS]) {
      expect(tlMetnindenKurus(kurustanTlMetni(kurus))).toBe(kurus);
    }
    expect(kurustanTlMetni(520050)).toBe("5200,50");
  });
});
