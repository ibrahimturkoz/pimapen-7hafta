import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

let istemci: SupabaseClient | undefined;

// Secret key RLS'i atlar. Yalnız herkese açık talep akışında, dar sorgularla kullanılır.
export function yoneticiIstemcisi(): SupabaseClient {
  istemci ??= createClient(env().NEXT_PUBLIC_SUPABASE_URL, env().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return istemci;
}
