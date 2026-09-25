// ==============================================================================
// SUPABASE EDGE FUNCTION: notify-support-ticket
// Avisa o dono da plataforma por e-mail (Resend) quando um cliente abre um chamado.
// Quem chama precisa estar logado e ser o autor do chamado; o destinatario vem do secret
// CONTACT_NOTIFY_EMAIL (nunca do corpo). Falha aqui nao afeta o chamado, que ja esta gravado.
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || 'https://sistema-rh-psi.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin') || '';
  const cors = {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json(405, { success: false });

  const url = Deno.env.get('SUPABASE_URL') || '';
  const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const { data: auth } = await createClient(url, Deno.env.get('SUPABASE_ANON_KEY') || '', {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  }).auth.getUser();
  if (!jwt || !auth?.user) return json(401, { success: false });

  let ticketId = '';
  try { ticketId = String((await req.json()).ticket_id ?? ''); } catch { /* corpo invalido */ }
  if (!/^[0-9a-f-]{36}$/i.test(ticketId)) return json(400, { success: false });

  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '');
  const { data: t } = await admin
    .from('support_tickets')
    .select('category, subject, message, first_response_due_at, created_by, companies(nome_fantasia)')
    .eq('id', ticketId)
    .maybeSingle();
  if (!t || t.created_by !== auth.user.id) return json(403, { success: false });

  const key = Deno.env.get('RESEND_API_KEY');
  const to = Deno.env.get('CONTACT_NOTIFY_EMAIL');
  if (!key || !to) return json(200, { success: true, sent: false }); // sem e-mail configurado: so nao avisa

  const company = (t as any).companies?.nome_fantasia ?? 'empresa';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('NOTIFICATIONS_FROM_EMAIL') || 'Grid RH <onboarding@resend.dev>',
      to,
      subject: `[${t.category}] Chamado de ${company}: ${t.subject}`,
      html: `<p><strong>${escapeHtml(company)}</strong> abriu um chamado (${escapeHtml(t.category)}).</p>
             <p><strong>${escapeHtml(t.subject)}</strong></p>
             <p style="white-space:pre-wrap">${escapeHtml(t.message)}</p>
             <p>Primeira resposta até: ${escapeHtml(new Date(t.first_response_due_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }))}</p>`,
    }),
  });
  return json(200, { success: true, sent: res.ok });
});
