// ==============================================================================
// SUPABASE EDGE FUNCTION: asaas-create-subscription
// Uso exclusivo do DONO da plataforma (com MFA confirmado, aal2).
// Cria (ou reaproveita) o cliente no Asaas e a assinatura recorrente para uma empresa,
// e grava asaas_customer_id/asaas_subscription_id em `subscriptions`. Nao muda o status
// da assinatura (TRIAL/ACTIVE/...): isso so acontece quando o primeiro pagamento chega
// pelo asaas-webhook.
//
// Variaveis de ambiente exigidas (definidas pelo dono, nunca pelo codigo):
//   ASAAS_API_KEY  — chave de API do Asaas (sandbox ou producao)
//   ASAAS_API_URL  — opcional; default aponta para o SANDBOX (evita cobranca real sem querer)
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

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
    if (!asaasApiKey) return json(500, { success: false, error: 'ASAAS_API_KEY não configurada. Peça ao dono da plataforma para defini-la como secret da função.' });

    const admin = createClient(supabaseUrl, serviceKey);

    // ---- identidade: dono da plataforma com MFA (aal2) ----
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
    } catch {
      return json(400, { success: false, error: 'Corpo inválido.' });
    }
    const companyId = String(body.company_id ?? '');
    if (!companyId) return json(400, { success: false, error: 'Informe a empresa.' });

    const { data: company } = await admin.from('companies').select('id, razao_social, nome_fantasia, cnpj').eq('id', companyId).single();
    if (!company) return json(404, { success: false, error: 'Empresa não encontrada.' });

    const { data: existingSub } = await admin.from('subscriptions').select('billing_email, asaas_customer_id, asaas_subscription_id').eq('company_id', companyId).maybeSingle();
    if (existingSub?.asaas_subscription_id) {
      return json(409, { success: false, error: 'Esta empresa já tem uma assinatura no Asaas.' });
    }

    let billingEmail = String(body.billing_email ?? existingSub?.billing_email ?? '').trim().toLowerCase();
    if (!billingEmail) {
      const { data: rhAdmin } = await admin
        .from('profiles')
        .select('email')
        .eq('company_id', companyId)
        .eq('role', 'RH_ADMIN')
        .eq('is_active', true)
        .order('created_at')
        .limit(1)
        .maybeSingle();
      billingEmail = rhAdmin?.email ?? '';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail)) {
      return json(400, { success: false, error: 'Informe um e-mail de cobrança válido (a empresa não tem RH_ADMIN ativo com e-mail).' });
    }

    const cpfCnpj = String(company.cnpj ?? '').replace(/\D/g, '');
    if (cpfCnpj.length !== 14) return json(400, { success: false, error: 'CNPJ da empresa inválido para faturar.' });

    const { data: employees } = await admin.rpc('active_employee_count', { p_company_id: companyId });
    const { data: monthlyCents } = await admin.rpc('compute_monthly_price_cents', { p_employees: employees ?? 0, p_company_id: companyId });
    if (!monthlyCents || monthlyCents <= 0) return json(400, { success: false, error: 'Valor mensal calculado é zero — confirme os preços em Assinaturas & Planos.' });

    const asaas = async (path: string, init: RequestInit) => {
      const res = await fetch(`${asaasApiUrl}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', access_token: asaasApiKey, ...(init.headers ?? {}) },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.errors?.[0]?.description || `Asaas retornou ${res.status}`);
      return data;
    };

    // Cliente: reaproveita se ja existe um com o mesmo CNPJ, senao cria.
    let customerId = existingSub?.asaas_customer_id ?? null;
    if (!customerId) {
      const found = await asaas(`/customers?cpfCnpj=${cpfCnpj}`, { method: 'GET' });
      customerId = found?.data?.[0]?.id ?? null;
    }
    if (!customerId) {
      const created = await asaas('/customers', {
        method: 'POST',
        body: JSON.stringify({
          name: company.razao_social,
          cpfCnpj,
          email: billingEmail,
          externalReference: company.id,
        }),
      });
      customerId = created.id;
    }

    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + 7);

    const subscription = await asaas('/subscriptions', {
      method: 'POST',
      body: JSON.stringify({
        customer: customerId,
        billingType: 'UNDEFINED', // cliente escolhe Pix/boleto/cartao no checkout do Asaas
        cycle: 'MONTHLY',
        value: monthlyCents / 100,
        nextDueDate: nextDueDate.toISOString().slice(0, 10),
        description: `Grid RH — ${company.nome_fantasia}`,
        externalReference: company.id,
      }),
    });

    const { error: updateErr } = await admin
      .from('subscriptions')
      .update({
        billing_email: billingEmail,
        asaas_customer_id: customerId,
        asaas_subscription_id: subscription.id,
        updated_at: new Date().toISOString(),
      })
      .eq('company_id', companyId);
    if (updateErr) return json(500, { success: false, error: 'Assinatura criada no Asaas, mas falhou ao salvar no banco. Anote o id: ' + subscription.id });

    await admin.from('audit_logs').insert({
      company_id: companyId,
      actor_id: owner.id,
      actor_email: owner.email,
      action_type: 'INSERT',
      target_resource: 'subscriptions',
      details: `Cobrança automática ativada no Asaas (assinatura ${subscription.id}), valor mensal ${(monthlyCents / 100).toFixed(2)}.`,
    });

    return json(200, { success: true, asaas_customer_id: customerId, asaas_subscription_id: subscription.id });
  } catch (err: any) {
    console.error('[asaas-create-subscription]', err);
    return json(500, { success: false, error: err?.message || 'Erro interno.' });
  }
});
