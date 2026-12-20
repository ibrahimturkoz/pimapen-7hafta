// Tüm fiyat yuvarlaması buradan geçer: kuruşa, yarım yukarı (0,5 kuruş → 1 kuruş).
// Her döküm satırı bir kez yuvarlanır; toplam, yuvarlanmış satırların toplamıdır.
export function kurusaYuvarla(pay: bigint, payda: bigint): bigint {
  if (pay < 0n || payda <= 0n) {
    throw new RangeError("Yuvarlama yalnız negatif olmayan pay ve pozitif payda ile yapılır");
  }
  return (pay * 2n + payda) / (payda * 2n);
}
