import { Document, Page, StyleSheet, Text, View, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { DOKUM_BASLIKLARI, kurusMetni } from "@/lib/pricing";
import { gunMetni, olcuMetni } from "./metin";
import { PDF_RENKLERI as R } from "./renkler";
import type { TeklifPdfVerisi } from "./tur";

export const PDF_YAZI_TIPI = "Inter";

const s = StyleSheet.create({
  sayfa: {
    fontFamily: PDF_YAZI_TIPI,
    fontSize: 10,
    lineHeight: 1.4,
    color: R.fg,
    paddingTop: 40,
    paddingBottom: 56,
    paddingHorizontal: 40,
  },
  ust: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: R.border,
  },
  // Satır yüksekliği sayfadan mutlak değer olarak miras kalır; büyük yazıda yeniden verilmeli.
  atolyeAdi: { fontSize: 16, lineHeight: 1.3, fontWeight: 600, marginBottom: 2 },
  soluk: { color: R.muted },
  baslik: { fontSize: 14, lineHeight: 1.3, fontWeight: 600, textAlign: "right", marginBottom: 2 },
  sagMetin: { textAlign: "right" },
  hitap: { marginTop: 20, marginBottom: 12 },
  tablo: { marginTop: 4 },
  tabloBaslik: {
    flexDirection: "row",
    backgroundColor: R.surface,
    borderBottomWidth: 1,
    borderBottomColor: R.borderStrong,
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontWeight: 600,
  },
  satir: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: R.border,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  kalemSutun: { flex: 1, paddingRight: 8 },
  adetSutun: { width: 44, textAlign: "right" },
  paraSutun: { width: 96, textAlign: "right" },
  kalemAdi: { fontWeight: 600 },
  toplam: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    paddingTop: 10,
    paddingHorizontal: 8,
    borderTopWidth: 2,
    borderTopColor: R.borderStrong,
    fontSize: 12,
    lineHeight: 1.3,
    fontWeight: 600,
  },
  notlar: { marginTop: 24, gap: 4, color: R.muted },
  alt: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: R.muted,
  },
});

// Bileşen değil, belge öğesi döner: renderToBuffer kök olarak Document bekler.
export function teklifBelgesi(veri: TeklifPdfVerisi): ReactElement<DocumentProps> {
  const iletisim = [veri.atolye.telefon, veri.atolye.eposta].filter(Boolean).join(" · ");
  const gecerlilik = gunMetni(veri.gecerlilikTarihi);

  return (
    <Document
      title={`Fiyat teklifi · ${veri.atolye.ad}`}
      author={veri.atolye.ad}
      subject="Fiyat teklifi"
      creator="TeklifUsta"
      producer="TeklifUsta"
      language="tr-TR"
    >
      <Page size="A4" style={s.sayfa}>
        <View style={s.ust}>
          <View>
            <Text style={s.atolyeAdi}>{veri.atolye.ad}</Text>
            {iletisim && <Text style={s.soluk}>{iletisim}</Text>}
          </View>
          <View>
            <Text style={s.baslik}>Fiyat Teklifi</Text>
            <Text style={s.sagMetin}>Tarih: {gunMetni(veri.teklifTarihi)}</Text>
            <Text style={s.sagMetin}>Geçerlilik: {gecerlilik}</Text>
          </View>
        </View>

        <Text style={s.hitap}>
          Sayın {veri.musteriAd}, talebiniz için fiyat teklifimiz aşağıdadır.
        </Text>

        <View style={s.tablo}>
          <View style={s.tabloBaslik} fixed>
            <Text style={s.kalemSutun}>{DOKUM_BASLIKLARI.kalem}</Text>
            <Text style={s.adetSutun}>Adet</Text>
            <Text style={s.paraSutun}>{DOKUM_BASLIKLARI.birimFiyat}</Text>
            <Text style={s.paraSutun}>{DOKUM_BASLIKLARI.tutar}</Text>
          </View>
          {veri.kalemler.map((k, i) => (
            <View key={i} style={s.satir} wrap={false}>
              <View style={s.kalemSutun}>
                <Text style={s.kalemAdi}>{k.urunAdi}</Text>
                <Text style={s.soluk}>{olcuMetni(k)}</Text>
                {k.secenekler.length > 0 && <Text style={s.soluk}>{k.secenekler.join(", ")}</Text>}
              </View>
              <Text style={s.adetSutun}>{k.adet}</Text>
              <Text style={s.paraSutun}>{kurusMetni(k.birimFiyatKurus)}</Text>
              <Text style={s.paraSutun}>{kurusMetni(k.tutarKurus)}</Text>
            </View>
          ))}
          <View style={s.toplam} wrap={false}>
            <Text>{DOKUM_BASLIKLARI.toplam}</Text>
            <Text>{kurusMetni(veri.toplamKurus)}</Text>
          </View>
        </View>

        <View style={s.notlar} wrap={false}>
          <Text>Bu teklif {gecerlilik} tarihine kadar geçerlidir.</Text>
          <Text>Ölçüler atölye tarafından yerinde teyit edildikten sonra kesinleşir.</Text>
        </View>

        <View style={s.alt} fixed>
          <Text>{veri.atolye.ad}</Text>
          <Text render={({ pageNumber, totalPages }) => `Sayfa ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
