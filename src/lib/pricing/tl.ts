import { MAX_TUTAR_KURUS } from "./sinirlar";

const BINLIKLI = /^\d{1,3}(\.\d{3})+$/;
const DUZ = /^\d+$/;

// Kullanıcının yazdığı TL tutarını kuruşa çevirir; ondalık sayı (float) kullanılmaz.
// Türkçe biçim: "1.250,50" → 125050. Virgül yoksa "1.250" binlik, "1250.5" ondalık sayılır.
// Kuruştan fazla hane, eksi, harf ya da sınır aşımı → null.
export function tlMetnindenKurus(metin: string): number | null {
  const temiz = metin.replace(/\s|₺|TL$/gi, "");
  if (temiz.length === 0 || temiz.length > 20) return null;

  let lira: string;
  let kurus = "";
  const virgul = temiz.split(",");
  if (virgul.length > 2) return null;

  if (virgul.length === 2) {
    [lira, kurus] = virgul as [string, string];
    if (BINLIKLI.test(lira)) lira = lira.replaceAll(".", "");
    if (!/^\d{1,2}$/.test(kurus)) return null;
  } else if (BINLIKLI.test(temiz)) {
    lira = temiz.replaceAll(".", "");
  } else {
    const nokta = temiz.split(".");
    if (nokta.length > 2) return null;
    lira = nokta[0]!;
    kurus = nokta[1] ?? "";
    if (nokta.length === 2 && !/^\d{1,2}$/.test(kurus)) return null;
  }

  if (!DUZ.test(lira) || lira.length > 12) return null;
  const sonuc = Number(lira) * 100 + Number(kurus.padEnd(2, "0") || "0");
  return Number.isSafeInteger(sonuc) && sonuc <= MAX_TUTAR_KURUS ? sonuc : null;
}

// Form alanının varsayılan değeri: 125050 → "1250,50"; tlMetnindenKurus ile geri okunur.
export function kurustanTlMetni(kurus: number): string {
  return `${Math.trunc(kurus / 100)},${String(kurus % 100).padStart(2, "0")}`;
}
