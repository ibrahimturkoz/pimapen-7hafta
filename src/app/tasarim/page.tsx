import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SkeletonText } from "@/components/ui/skeleton";
import { AiSohbetOrnek } from "./ai-sohbet-ornek";

export const metadata: Metadata = {
  title: "Tasarım sistemi",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <>
      <h1>Tasarım sistemi</h1>

      <Card title="Düğmeler" description="Ekran başına tek birincil eylem.">
        <div className="flex flex-wrap gap-3">
          <Button>Teklif iste</Button>
          <Button variant="secondary">Vazgeç</Button>
          <Button variant="ghost">Ayrıntı</Button>
          <Button variant="danger">Sil</Button>
          <Button loading>Gönderiliyor…</Button>
        </div>
      </Card>

      <Card title="Form alanları">
        <Input
          label="Genişlik (mm)"
          name="genislik"
          inputMode="numeric"
          required
          hint="Örnek: 1200"
        />
        <Input
          label="E-posta"
          name="eposta"
          type="email"
          defaultValue="ornek@"
          error="E-posta adresi eksik görünüyor. ornek@alanadi.com biçiminde yazın."
        />
        <Select
          label="Ürün"
          name="urun"
          placeholder="Seçin"
          required
          options={[
            { value: "pencere", label: "PVC pencere" },
            { value: "kapi", label: "PVC kapı" },
          ]}
        />
      </Card>

      <Card title="Rozetler">
        <div className="flex flex-wrap gap-2">
          <Badge>Taslak</Badge>
          <Badge tone="info">Gönderildi</Badge>
          <Badge tone="success">Onaylandı</Badge>
          <Badge tone="warning">Bekliyor</Badge>
          <Badge tone="danger">Reddedildi</Badge>
        </div>
      </Card>

      <Alert tone="info" title="Bilgi">
        Teklifiniz e-postanıza gönderilecek.
      </Alert>
      <Alert tone="success" title="Kaydedildi">
        Değişiklikler kaydedildi.
      </Alert>
      <Alert tone="warning" title="Dikkat">
        Ölçüler yaklaşık; usta yerinde teyit eder.
      </Alert>
      <Alert tone="danger" title="Gönderilemedi">
        Bağlantı koptu. Bilgileriniz korunuyor; tekrar gönderin.
      </Alert>

      <Card
        title="AI talep sohbeti"
        description="Önizleme sahte çıkarıcıyla çalışır. Mesajda “hata” geçerse manuel form açılır."
      >
        <AiSohbetOrnek />
      </Card>

      <SkeletonText />
      <EmptyState
        title="Henüz talep yok"
        description="Yeni bir teklif talebi geldiğinde burada görünecek."
      />
      <ErrorState action={<Button>Tekrar dene</Button>} />
    </>
  );
}
