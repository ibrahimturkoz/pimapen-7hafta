export type TeklifPdfKalemi = {
  urunAdi: string;
  genislikMm: number;
  yukseklikMm: number;
  adet: number;
  // Seçilen ek kalemlerin görünen adları; zorunlu kalemler birim fiyata dahildir.
  secenekler: string[];
  birimFiyatKurus: number;
  tutarKurus: number;
};

export type TeklifPdfVerisi = {
  atolye: { ad: string; slug: string; telefon: string | null; eposta: string | null };
  musteriAd: string;
  // "YYYY-MM-DD", İstanbul günü.
  teklifTarihi: string;
  gecerlilikTarihi: string;
  kalemler: TeklifPdfKalemi[];
  toplamKurus: number;
};
