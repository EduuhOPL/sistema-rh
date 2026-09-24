// ==============================================================================
// SUPABASE EDGE FUNCTION: asaas-webhook  (PUBLICA: verify_jwt = false)
// Recebe as notificacoes de pagamento do Asaas e atualiza subscriptions/billing_invoices.
// Autenticidade: o Asaas reenvia, no cadastro do webhook, o token configurado em
// ASAAS_WEBHOOK_TOKEN no header "asaas-access-token" — sem ele (ou errado), 401.
// Idempotencia: cada par (evento, payment.id) vira a chave primaria de billing_webhook_events;
// um reenvio do Asaas (timeout, retry) cai no conflito de PK e nao repete o efeito.
// ==============================================================================

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { mapAsaasEvent } from '../_shared/asaasStatus.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok');
  if (req.method !== 'POST') return new Response('Método não permitido.', { status: 405 });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const webhookToken = Deno.env.get('ASAAS_WEBHOOK_TOKEN') || '';
    if (!supabaseUrl || !serviceKey || !webhookToken) {
      console.error('[asaas-webhook] SUPABASE_URL/SERVICE_ROLE_KEY/ASAAS_WEBHOOK_TOKEN não configurados.');
      return new Response('Serviço indisponível.', { status: 500 });
    }

    if ((req.headers.get('asaas-access-token') || '') !== webhookToken) {
      return new Response('Não autorizado.', { status: 401 });
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return new Response('Corpo inválido.', { status: 400 });
    }

    const eventName = String(body?.event ?? '');
    const payment = body?.payment;
    if (!eventName || !payment?.id) return new Response('Evento inválido.', { status: 400 });

    const admin = createClient(supabaseUrl, serviceKey);

    const eventId = `${eventName}:${payment.id}`;
    const { error: dupError } = await admin.from('billing_webhook_events').insert({ id: eventId, payload: body });
    if (dupError) {
      if (dupError.code === '23505') return new Response('ok (evento duplicado)', { status: 200 });
      console.error('[asaas-webhook] insert billing_webhook_events', dupError.message);
      return new Response('Erro interno.', { status: 500 });
    }

    const mapping = mapAsaasEvent(eventName);
    if (!mapping) return new Response('ok (evento não mapeado)', { status: 200 });

    const { data: sub } = await admin
      .from('subscriptions')
      .select('company_id')
      .or(`asaas_customer_id.eq.${payment.customer ?? ''},asaas_subscription_id.eq.${payment.subscription ?? ''}`)
      .maybeSingle();

    if (!sub) {
      console.error('[asaas-webhook] nenhuma assinatura vinculada ao pagamento', payment.id);
      return new Response('ok (assinatura não encontrada)', { status: 200 });
    }

    // Quantos colaboradores ativos estavam sendo cobrados: registrado quando a cobranca nasce (nao muda depois).
    let employeesBilled: number | undefined;
    if (eventName === 'PAYMENT_CREATED') {
      const { data: n } = await admin.rpc('active_employee_count', { p_company_id: sub.company_id });
      employeesBilled = typeof n === 'number' ? n : undefined;
    }

    await admin.from('billing_invoices').upsert(
      {
        company_id: sub.company_id,
        ...(employeesBilled !== undefined ? { employees_billed: employeesBilled } : {}),
        gateway_payment_id: payment.id,
        amount_cents: Math.round(Number(payment.value ?? 0) * 100),
        status: mapping.invoiceStatus,
        due_date: payment.dueDate ?? null,
        paid_at: mapping.paid ? payment.paymentDate ?? new Date().toISOString() : null,
        invoice_url: payment.invoiceUrl ?? null,
      },
      { onConflict: 'gateway_payment_id' }
    );

    if (mapping.subscriptionStatus) {
      const patch: Record<string, unknown> = { status: mapping.subscriptionStatus, updated_at: new Date().toISOString() };
      if (mapping.subscriptionStatus === 'ACTIVE') {
        patch.grace_until = null;
      } else if (mapping.subscriptionStatus === 'PAST_DUE') {
        const { data: settings } = await admin.from('billing_settings').select('grace_days').eq('id', true).single();
        patch.grace_until = new Date(Date.now() + (settings?.grace_days ?? 7) * 86_400_000).toISOString();
      }
      await admin.from('subscriptions').update(patch).eq('company_id', sub.company_id);

      await admin.from('audit_logs').insert({
        company_id: sub.company_id,
        actor_email: 'webhook@asaas',
        action_type: 'UPDATE',
        target_resource: 'subscriptions',
        details: `Status alterado para ${mapping.subscriptionStatus} pelo webhook do Asaas (evento ${eventName}, pagamento ${payment.id}).`,
      });
    }

    return new Response('ok', { status: 200 });
  } catch (err) {
    console.error('[asaas-webhook]', err);
    return new Response('Erro interno.', { status: 500 });
  }
});
