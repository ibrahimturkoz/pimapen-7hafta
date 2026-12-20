const HTML_KACIS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function htmlKacis(metin: string): string {
  return metin.replace(/[&<>"']/g, (k) => HTML_KACIS[k] ?? k);
}

// Konu ve düz metin satırı: satır sonu, kontrol ve yön karakterleri atılır, boşluk sadeleşir.
export function tekSatir(metin: string, enFazla = 120): string {
  return metin
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, enFazla);
}
