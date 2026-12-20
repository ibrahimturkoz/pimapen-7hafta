import "server-only";
import { env } from "@/lib/env";

export function takipBaglantisi(takipKodu: string): string {
  return new URL(`/takip/${encodeURIComponent(takipKodu)}`, env().SITE_URL).toString();
}
