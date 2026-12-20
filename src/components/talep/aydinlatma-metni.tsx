export const AYDINLATMA_ID = "aydinlatma-metni";

// 6698 sayılı KVKK md. 10 kapsamında aydınlatma. Açık rıza istenmez: işleme, teklif
// (sözleşme kurulması) için gereklidir (md. 5/2-c).
export function AydinlatmaMetni({
  atolyeAdi,
  telefon,
  eposta,
}: {
  atolyeAdi: string;
  telefon: string | null;
  eposta: string | null;
}) {
  const iletisim = [telefon, eposta].filter(Boolean).join(" · ");
  return (
    <details id={AYDINLATMA_ID} className="border-border rounded-lg border p-4">
      <summary className="min-h-touch flex cursor-pointer items-center font-semibold">
        Kişisel verilerin işlenmesi hakkında aydınlatma metni
      </summary>
      <div className="text-muted mt-3 flex flex-col gap-3 text-sm">
        <p>
          <strong className="text-fg">Veri sorumlusu:</strong> {atolyeAdi}
          {iletisim && ` (${iletisim})`}. Teklif altyapısını TeklifUsta sağlar.
        </p>
        <p>
          <strong className="text-fg">İşlenen veriler:</strong> adınız, telefon numaranız, isteğe
          bağlı e-posta adresiniz, talep mesajınız, ölçüler ve ürün seçimleriniz.
        </p>
        <p>
          <strong className="text-fg">Amaç ve hukuki sebep:</strong> teklif hazırlamak ve teklif
          hakkında sizinle iletişime geçmek. Hukuki sebep, bir sözleşmenin kurulması için gerekli
          olmasıdır (KVKK md. 5/2-c).
        </p>
        <p>
          <strong className="text-fg">Aktarım:</strong> veriler barındırma ve veritabanı hizmet
          sağlayıcılarında saklanır. Yazdığınız talep mesajı, ölçüleri okumak için yurt dışındaki
          bir yapay zekâ hizmetine (Google Gemini) iletilir; bu nedenle mesaja ad, telefon gibi
          kişisel bilgi yazmayın.
        </p>
        <p>
          <strong className="text-fg">Saklama:</strong> teklif ve sipariş süreci boyunca ve yasal
          saklama süreleri kadar; süre bitince silinir ya da anonimleştirilir.
        </p>
        <p>
          <strong className="text-fg">Haklarınız (KVKK md. 11):</strong> verilerinizin işlenip
          işlenmediğini öğrenme, düzeltilmesini ya da silinmesini isteme ve itiraz etme haklarınızı
          yukarıdaki iletişim bilgileriyle atölyeye başvurarak kullanabilirsiniz.
        </p>
      </div>
    </details>
  );
}
