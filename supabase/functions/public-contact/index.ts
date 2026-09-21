// ==============================================================================
// SUPABASE EDGE FUNCTION: public-contact  (PUBLICA: verify_jwt = false)
// Recebe o formulario de contato da landing page e grava em contact_requests.
// Defesas: campo-isca (honeypot), limite por IP (hash) e global por hora, validacao de tamanho/formato,
// CORS restrito ao app. Opcional: e-mail de aviso via Resend (RESEND_API_KEY + CONTACT_NOTIFY_EMAIL).
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || 'https://sistema-rh-psi.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

const RANGES = ['Até 15', '16 a 50', '51 a 100', '101 a 300', 'Mais de 300'];
const PER_IP_PER_HOUR = 5;
const GLOBAL_PER_HOUR = 100;

function buildCors(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCors(req);
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { success: false, error: 'Método não permitido.' });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    if (!supabaseUrl || !serviceKey) return json(500, { success: false, error: 'Serviço indisponível.' });

    let body: any;
    try {
      body = await req.json();
    } catch {
      return json(400, { success: false, error: 'Requisição inválida.' });
    }

    // Robos preenchem o campo escondido: responde "ok" sem gravar nada
    if (String(body.website ?? '').trim() !== '') return json(200, { success: true });

    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const company = String(body.company ?? '').trim();
    const employeesRange = String(body.employees_range ?? '');
    const message = String(body.message ?? '').trim();

    if (name.length < 2 || name.length > 120) return json(400, { success: false, error: 'Informe seu nome.' });
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { success: false, error: 'E-mail inválido.' });
    if (phone.length > 30) return json(400, { success: false, error: 'Telefone inválido.' });
    if (company.length < 2 || company.length > 120) return json(400, { success: false, error: 'Informe o nome da empresa.' });
    if (!RANGES.includes(employeesRange)) return json(400, { success: false, error: 'Selecione o número de colaboradores.' });
    if (message.length > 2000) return json(400, { success: false, error: 'A mensagem é muito longa.' });
    if (body.consent !== true) return json(400, { success: false, error: 'É preciso concordar com o contato para enviar.' });

    const admin = createClient(supabaseUrl, serviceKey);

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'desconhecido';
    const ipHash = await sha256Hex(`${Deno.env.get('CONTACT_SALT') || 'grid-rh'}|${ip}`);
    const since = new Date(Date.now() - 3_600_000).toISOString();

    const [{ count: fromIp }, { count: overall }] = await Promise.all([
      admin.from('contact_requests').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since),
      admin.from('contact_requests').select('id', { count: 'exact', head: true }).gte('created_at', since),
    ]);
    if ((fromIp ?? 0) >= PER_IP_PER_HOUR || (overall ?? 0) >= GLOBAL_PER_HOUR) {
      return json(429, { success: false, error: 'Muitas solicitações. Tente novamente mais tarde.' });
    }

    const { error: insertError } = await admin.from('contact_requests').insert({
      name,
      email,
      phone: phone || null,
      company,
      employees_range: employeesRange,
      message: message || null,
      consent_at: new Date().toISOString(),
      ip_hash: ipHash,
    });
    if (insertError) {
      console.error('[public-contact] insert', insertError.message);
      return json(500, { success: false, error: 'Não foi possível enviar agora. Tente novamente.' });
    }

    // Aviso por e-mail (opcional; nunca impede o registro do contato)
    const resendKey = Deno.env.get('RESEND_API_KEY');
    const notifyTo = Deno.env.get('CONTACT_NOTIFY_EMAIL');
    if (resendKey && notifyTo) {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: Deno.env.get('NOTIFICATIONS_FROM_EMAIL') || 'Grid RH <onboarding@resend.dev>',
            to: notifyTo,
            subject: `Novo contato pela landing: ${company}`,
            html: `<p><strong>${escapeHtml(name)}</strong> (${escapeHtml(email)}${phone ? ', ' + escapeHtml(phone) : ''})</p>
                   <p>Empresa: ${escapeHtml(company)} — Colaboradores: ${escapeHtml(employeesRange)}</p>
                   <p>${escapeHtml(message || '(sem mensagem)')}</p>`,
          }),
        });
      } catch (err) {
        console.error('[public-contact] aviso por e-mail falhou', err);
      }
    }

    return json(200, { success: true });
  } catch (err) {
    console.error('[public-contact]', err);
    return json(500, { success: false, error: 'Erro interno.' });
  }
});
