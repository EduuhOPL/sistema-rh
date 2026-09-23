-- ==============================================================================
-- MIGRATION: 20260922000001_asaas_billing_phase2.sql
-- Cobranca automatica (Asaas), Fase 2 do item 2.5 do PLANO_CORRECAO_PRONTIDAO_SAAS.md.
-- A criacao da assinatura no Asaas e o processamento do webhook rodam nas Edge Functions
-- asaas-create-subscription e asaas-webhook (service_role, fora do alcance da RLS).
-- Esta migration so estende a visao do dono da plataforma para incluir os campos que
-- essas funcoes passam a preencher (billing_email, asaas_customer_id, asaas_subscription_id).
-- ==============================================================================

DROP FUNCTION IF EXISTS public.owner_billing_overview();

CREATE OR REPLACE FUNCTION public.owner_billing_overview()
RETURNS TABLE (
    company_id UUID, nome_fantasia TEXT, status TEXT, is_exempt BOOLEAN, blocked BOOLEAN,
    trial_ends_at TIMESTAMPTZ, grace_until TIMESTAMPTZ, billing_cycle TEXT, custom_price_cents INTEGER,
    employees INTEGER, monthly_price_cents INTEGER,
    billing_email TEXT, asaas_customer_id TEXT, asaas_subscription_id TEXT
) AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.nome_fantasia::text, sub.status, sub.is_exempt, public.company_blocked_internal(c.id),
               sub.trial_ends_at, sub.grace_until, sub.billing_cycle, sub.custom_price_cents,
               public.active_employee_count(c.id), public.compute_monthly_price_cents(public.active_employee_count(c.id), c.id),
               sub.billing_email, sub.asaas_customer_id, sub.asaas_subscription_id
        FROM public.companies c
        LEFT JOIN public.subscriptions sub ON sub.company_id = c.id
        ORDER BY c.nome_fantasia;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.owner_billing_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owner_billing_overview() TO authenticated;

-- deduplicacao dos webhooks do Asaas ja usa a chave primaria de billing_webhook_events (id).
-- billing_invoices.gateway_payment_id ja e UNIQUE (migration 20260919000008): upsert por esse campo.
