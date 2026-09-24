// ==============================================================================
// SUPABASE EDGE FUNCTION: health  (PUBLICA: verify_jwt = false)
// Verificacao de saude para monitor externo (UptimeRobot etc.) e para a pagina /status.
// Faz o caminho REAL de um visitante anonimo: chama active_announcements() com a chave publica.
// Devolve 200 {status:"ok"} ou 503 {status:"degraded"}. Nenhum dado pessoal.
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || 'https://sistema-rh-psi.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin') || '';
  const cors = {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const started = Date.now();
  let database = false;
  let announcements: unknown[] = [];
  try {
    const url = Deno.env.get('SUPABASE_URL') || '';
    const anon = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const { data, error } = await createClient(url, anon).rpc('active_announcements');
    database = !error;
    announcements = (data as unknown[]) ?? [];
  } catch (err) {
    console.error('[health]', err);
  }

  const body = {
    status: database ? 'ok' : 'degraded',
    checks: { database: { ok: database, ms: Date.now() - started } },
    checked_at: new Date().toISOString(),
    announcements,
  };
  return new Response(JSON.stringify(body), {
    status: database ? 200 : 503,
    headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
});
