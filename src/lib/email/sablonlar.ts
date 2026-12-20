import { SIPARIS_DURUM_ETIKETI, type SiparisDurumu } from "@/lib/durumlar";
import { gunMetni } from "@/lib/pdf";
import { kurusMetni } from "@/lib/pricing";
import { htmlKacis, tekSatir } from "./kacis";

export type Eposta = { konu: string; html: string; metin: string };

export type EpostaAtolyesi = { ad: string; telefon: string | null };

type Ortak = { musteriAd: string; atolye: EpostaAtolyesi; takipUrl: string };

export type TeklifEpostasiVerisi = Ortak & { toplamKurus: number; gecerlilikGunu: string | null };
export type OnayEpostasiVerisi = Ortak & { toplamKurus: number };
export type DurumEpostasiVerisi = Ortak & { durum: SiparisDurumu };

// Değerler globals.css açık tema token'larıyla aynı; e-posta istemcileri CSS değişkeni okumaz.
const RENK = {
  fg: "#111827",
  muted: "#4b5563",
  border: "#e5e7eb",
  surface: "#f6f7f9",
  primary: "#1d4ed8",
  onPrimary: "#ffffff",
} as const;

const YAZI = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

type Icerik = {
  konu: string;
  onizleme: string;
  baslik: string;
  paragraflar: string[];
  ozet?: [etiket: string, deger: string][];
  dugme: string;
};

function telefonBaglantisi(telefon: string): string {
  return `tel:${telefon.replace(/[^\d+]/g, "")}`;
}

function cerceve(veri: Ortak, icerik: Icerik): Eposta {
  const atolyeAd = tekSatir(veri.atolye.ad, 100);
  const musteriAd = tekSatir(veri.musteriAd, 100);
  const telefon = veri.atolye.telefon ? tekSatir(veri.atolye.telefon, 20) : null;
  const h = htmlKacis;

  const ozetHtml = icerik.ozet?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-top:1px solid ${RENK.border}">${icerik.ozet
        .map(
          ([etiket, deger]) =>
            `<tr><td style="padding:10px 0;border-bottom:1px solid ${RENK.border};color:${RENK.muted};font-size:14px">${h(etiket)}</td><td align="right" style="padding:10px 0;border-bottom:1px solid ${RENK.border};font-weight:600">${h(deger)}</td></tr>`,
        )
        .join("")}</table>`
    : "";

  const iletisimHtml = telefon
    ? `<p style="margin:0 0 8px">Sorunuz için ${h(atolyeAd)}: <a href="${h(telefonBaglantisi(telefon))}" style="color:${RENK.primary}">${h(telefon)}</a></p>`
    : "";

  const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${h(icerik.konu)}</title>
</head>
<body style="margin:0;padding:0;background:${RENK.surface}">
<div style="display:none;max-height:0;overflow:hidden">${h(icerik.onizleme)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${RENK.surface}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${RENK.border};border-radius:8px">
<tr><td style="padding:24px;font-family:${YAZI};font-size:16px;line-height:1.5;color:${RENK.fg}">
<p style="margin:0 0 4px;font-size:14px;color:${RENK.muted}">${h(atolyeAd)}</p>
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3">${h(icerik.baslik)}</h1>
<p style="margin:0 0 16px">Merhaba ${h(musteriAd)},</p>
${icerik.paragraflar.map((p) => `<p style="margin:0 0 16px">${h(p)}</p>`).join("\n")}
${ozetHtml}
<p style="margin:0 0 24px"><a href="${h(veri.takipUrl)}" style="display:inline-block;padding:12px 20px;background:${RENK.primary};color:${RENK.onPrimary};font-weight:600;text-decoration:none;border-radius:6px">${h(icerik.dugme)}</a></p>
<p style="margin:0 0 24px;font-size:14px;color:${RENK.muted}">Düğme açılmazsa bu bağlantıyı tarayıcıya yapıştırın: <span style="word-break:break-all">${h(veri.takipUrl)}</span></p>
<div style="border-top:1px solid ${RENK.border};padding-top:16px;font-size:14px;color:${RENK.muted}">
${iletisimHtml}<p style="margin:0">Bu e-postayı ${h(atolyeAd)} atölyesinden teklif istediğiniz için aldınız. Takip bağlantısı siparişinize erişim sağlar; kimseyle paylaşmayın.</p>
</div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const metin = [
    atolyeAd,
    "",
    icerik.baslik,
    "",
    `Merhaba ${musteriAd},`,
    "",
    ...icerik.paragraflar.flatMap((p) => [p, ""]),
    ...(icerik.ozet?.map(([etiket, deger]) => `${etiket}: ${deger}`) ?? []),
    ...(icerik.ozet?.length ? [""] : []),
    `${icerik.dugme}: ${veri.takipUrl}`,
    "",
    ...(telefon ? [`Sorunuz için ${atolyeAd}: ${telefon}`] : []),
    `Bu e-postayı ${atolyeAd} atölyesinden teklif istediğiniz için aldınız. Takip bağlantısını kimseyle paylaşmayın.`,
  ].join("\n");

  return { konu: tekSatir(icerik.konu, 150), html, metin };
}

export function teklifEpostasi(veri: TeklifEpostasiVerisi): Eposta {
  const atolye = tekSatir(veri.atolye.ad, 100);
  const ozet: [string, string][] = [["Toplam", kurusMetni(veri.toplamKurus)]];
  if (veri.gecerlilikGunu) ozet.push(["Son geçerlilik", gunMetni(veri.gecerlilikGunu)]);
  return cerceve(veri, {
    konu: `Teklifiniz hazır · ${atolye}`,
    onizleme: `Toplam ${kurusMetni(veri.toplamKurus)}. Ayrıntıları görüp onaylayabilirsiniz.`,
    baslik: "Teklifiniz hazır",
    paragraflar: [
      "Ölçülerinize göre teklifiniz hazırlandı. Kalemleri inceleyip uygun bulursanız aynı sayfadan onaylayabilirsiniz.",
    ],
    ozet,
    dugme: "Teklifi görüntüle",
  });
}

export function onayEpostasi(veri: OnayEpostasiVerisi): Eposta {
  const atolye = tekSatir(veri.atolye.ad, 100);
  return cerceve(veri, {
    konu: `Siparişiniz alındı · ${atolye}`,
    onizleme: "Teklifinizi onayladınız; siparişiniz atölyeye iletildi.",
    baslik: "Siparişiniz alındı",
    paragraflar: [
      "Teklifinizi onayladınız ve siparişiniz atölyeye iletildi. Üretim başladığında size yeniden haber vereceğiz.",
    ],
    ozet: [["Toplam", kurusMetni(veri.toplamKurus)]],
    dugme: "Siparişi takip et",
  });
}

const DURUM_METNI: Record<SiparisDurumu, { baslik: string; paragraf: string }> = {
  alindi: {
    baslik: "Siparişiniz alındı",
    paragraf: "Siparişiniz atölyeye iletildi. Üretim başladığında size yeniden haber vereceğiz.",
  },
  uretimde: {
    baslik: "Siparişiniz üretimde",
    paragraf: "Siparişiniz üretime alındı. Teslime hazır olduğunda size yeniden haber vereceğiz.",
  },
  hazir: {
    baslik: "Siparişiniz teslime hazır",
    paragraf: "Siparişiniz hazır. Teslim ya da montaj zamanını ayarlamak için atölyeyi arayın.",
  },
  teslim_edildi: {
    baslik: "Siparişiniz teslim edildi",
    paragraf: "Siparişiniz teslim edildi. Bizi tercih ettiğiniz için teşekkür ederiz.",
  },
  iptal: {
    baslik: "Siparişiniz iptal edildi",
    paragraf: "Siparişiniz iptal edildi. Ayrıntı için atölyeyi arayın.",
  },
};

export function durumEpostasi(veri: DurumEpostasiVerisi): Eposta {
  const atolye = tekSatir(veri.atolye.ad, 100);
  const { baslik, paragraf } = DURUM_METNI[veri.durum];
  return cerceve(veri, {
    konu: `${baslik} · ${atolye}`,
    onizleme: paragraf,
    baslik,
    paragraflar: [paragraf],
    ozet: [["Durum", SIPARIS_DURUM_ETIKETI[veri.durum]]],
    dugme: "Siparişi takip et",
  });
}
