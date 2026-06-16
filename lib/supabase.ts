import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Cliente para leitura no frontend (chave anônima).
// Retorna null quando o Supabase ainda não foi configurado — nesse caso a
// aplicação usa os dados de exemplo (lib/sample-data.ts), permitindo rodar
// o projeto sem banco.
let browserClient: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (browserClient !== undefined) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  browserClient = url && key ? createClient(url, key) : null;
  return browserClient;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

// Cliente com service role — somente para scripts de ingestão (servidor).
export function getServiceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY para rodar os coletores."
    );
  }
  return createClient(url, key, {
    auth: { persistSession: false },
  });
}
