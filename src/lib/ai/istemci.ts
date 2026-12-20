// Model bağdaştırıcısı. Araç (tool), veritabanı ya da fiyat erişimi verilmez; yalnız JSON metni döner.
export type AiIstegi = {
  sistem: string;
  icerik: string;
  jsonSemasi: unknown;
  maxCiktiToken: number;
  signal: AbortSignal;
};

export interface AiIstemcisi {
  jsonUret(istek: AiIstegi): Promise<string>;
}
