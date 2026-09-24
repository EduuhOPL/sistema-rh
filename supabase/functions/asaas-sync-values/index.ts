// ==============================================================================
// SUPABASE EDGE FUNCTION: asaas-sync-values
// Uso exclusivo do DONO da plataforma (MFA, aal2). Alinha o valor das assinaturas no Asaas ao numero
// ATUAL de colaboradores ativos (o valor no Asaas e fixado na ativacao e nao acompanha contratacoes/
// desligamentos sozinho).
//
// body { apply: false }  -> PREVIA (padrao): so calcula e mostra o que mudaria. Nao toca no Asaas.
// body { apply: true }   -> aplica as mudancas (PUT /subscriptions/{id}, so em cobrancas FUTURAS:
//                           updatePendingPayments = false, entao a cobranca ja emitida nao muda).
// body { company_id }    -> restringe a uma empresa.
// Nunca muda nada na duvida (ver _shared/asaasSync.ts).
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { planSync, SyncItem } from '../_shared/asaasSync.ts';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || 'https://sistema-rh-psi.vercel.app,http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

function buildCors(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Vary': 'Origin',
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCors(req);
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
    const asaasApiKey = Deno.env.get('ASAAS_API_KEY') || '';
    const asaasApiUrl = Deno.env.get('ASAAS_API_URL') || 'https://api-sandbox.asaas.com/v3';
    if (!supabaseUrl || !serviceKey || !anonKey) return json(500, { success: false, error: 'Função mal configurada.' });
    if (!asaasApiKey) return json(500, { success: false, error: 'ASAAS_API_KEY não configurada.' });

    const admin = createClient(supabaseUrl, serviceKey);

    const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!jwt) return json(401, { success: false, error: 'Acesso não autenticado.' });
    const { data: authData, error: authErr } = await createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
    }).auth.getUser();
    if (authErr || !authData?.user) return json(401, { success: false, error: 'Sessão inválida ou expirada.' });

    let aal = 'aal1';
    try {
      aal = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal ?? 'aal1';
    } catch { /* aal1 */ }
    const { data: owner } = await admin.from('profiles').select('id, email, is_platform_owner').eq('id', authData.user.id).single();
    if (!owner?.is_platform_owner) return json(403, { success: false, error: 'Apenas o dono da plataforma.' });
    if (aal !== 'aal2') return json(403, { success: false, error: 'Confirme o segundo fator (MFA) para continuar.' });

    let body: any = {};
    try {
      body = await req.json();
    } catch { /* corpo vazio = previa */ }
    const apply = body.apply === true;
    const onlyCompany = body.company_id ? String(body.company_id) : null;

    const asaas = async (path: string, init: RequestInit) => {
      const res = await fetch(`${asaasApiUrl}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', access_token: asaasApiKey, ...(init.headers ?? {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.errors?.[0]?.description || `Asaas retornou ${res.status}`);
      return data;
    };

    let query = admin
      .from('subscriptions')
      .select('company_id, is_exempt, asaas_subscription_id, companies(nome_fantasia)')
      .not('asaas_subscription_id', 'is', null);
    if (onlyCompany) query = query.eq('company_id', onlyCompany);
    const { data: subs, error: subsErr } = await query;
    if (subsErr) return json(500, { success: false, error: 'Não foi possível ler as assinaturas.' });

    const items: Array<SyncItem & { applied: boolean; error: string | null }> = [];
    for (const s of subs ?? []) {
      const { data: employees } = await admin.rpc('active_employee_count', { p_company_id: s.company_id });
      const { data: expected } = await admin.rpc('compute_monthly_price_cents', { p_employees: employees ?? 0, p_company_id: s.company_id });

      let currentCents: number | null = null;
      let asaasStatus: string | null = null;
      try {
        const sub = await asaas(`/subscriptions/${s.asaas_subscription_id}`, { method: 'GET' });
        currentCents = typeof sub.value === 'number' ? Math.round(sub.value * 100) : null;
        asaasStatus = sub.status ?? null;
      } catch { /* fica null: o plano vira SKIP */ }

      const plan = planSync({
        companyId: s.company_id,
        companyName: (s as any).companies?.nome_fantasia ?? s.company_id,
        asaasSubscriptionId: s.asaas_subscription_id,
        employees: employees ?? 0,
        expectedCents: Number(expected ?? 0),
        currentCents,
        asaasStatus,
        isExempt: Boolean(s.is_exempt),
      });

      let applied = false;
      let error: string | null = null;
      if (apply && plan.action === 'UPDATE') {
        try {
          await asaas(`/subscriptions/${plan.asaasSubscriptionId}`, {
            method: 'PUT',
            body: JSON.stringify({ value: plan.expectedCents / 100, updatePendingPayments: false }),
          });
          applied = true;
          await admin.from('audit_logs').insert({
            company_id: plan.companyId,
            actor_id: owner.id,
            actor_email: owner.email,
            action_type: 'UPDATE',
            target_resource: 'subscriptions',
            details: `Valor da assinatura no Asaas ajustado de ${((plan.currentCents ?? 0) / 100).toFixed(2)} para ${(plan.expectedCents / 100).toFixed(2)} (${plan.employees} colaboradores ativos).`,
            is_platform_support: true,
          });
        } catch (e: any) {
          error = e?.message || 'Falha ao atualizar no Asaas.';
        }
      }
      items.push({ ...plan, applied, error });
    }

    return json(200, { success: true, apply, items });
  } catch (err: any) {
    console.error('[asaas-sync-values]', err);
    return json(500, { success: false, error: err?.message || 'Erro interno.' });
  }
});
