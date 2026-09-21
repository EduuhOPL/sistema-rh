-- ==============================================================================
-- MIGRATION: 20260919000008_billing_foundation.sql
-- Origem: PLANO_CORRECAO_PRONTIDAO_SAAS.md, item 2.5 (cobranca e planos) - FASE 1.
--
-- Modelo: minimo mensal (cobre as primeiras N pessoas) + valor por colaborador ativo
-- com faixas de desconto por volume. Todos os valores sao CONFIGURAVEIS (billing_settings).
-- Os valores iniciais sao EXEMPLOS (is_configured = FALSE): a cobranca real so e habilitada
-- depois que o dono da plataforma confirma os precos.
--
-- Estados da assinatura: TRIAL -> ACTIVE -> PAST_DUE (carencia) -> bloqueio total;
-- SUSPENDED/CANCELED bloqueiam. O bloqueio e feito NO BANCO: current_user_company_id()
-- devolve NULL para empresa bloqueada, entao toda a RLS (que filtra por empresa) nega o acesso.
-- O usuario bloqueado ainda le o proprio perfil e o estado da assinatura (my_subscription_status).
-- O dono da plataforma (com MFA) e as empresas isentas nunca sao bloqueados.
--
-- FASE 2 (Asaas): webhook e criacao de cobrancas atualizam subscriptions/billing_invoices.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Configuracao de precos (singleton)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.billing_settings (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
    is_configured BOOLEAN NOT NULL DEFAULT FALSE,
    currency TEXT NOT NULL DEFAULT 'BRL',
    min_price_cents INTEGER NOT NULL DEFAULT 19900 CHECK (min_price_cents >= 0),
    min_included_employees INTEGER NOT NULL DEFAULT 15 CHECK (min_included_employees >= 0),
    -- faixas acima do minimo: [{"from":16,"to":100,"price_cents":1200},{"from":101,"to":null,"price_cents":900}]
    tiers JSONB NOT NULL DEFAULT '[{"from":16,"to":100,"price_cents":1200},{"from":101,"to":null,"price_cents":900}]'::jsonb,
    trial_days INTEGER NOT NULL DEFAULT 14 CHECK (trial_days >= 0),
    grace_days INTEGER NOT NULL DEFAULT 7 CHECK (grace_days >= 0),
    annual_months_free INTEGER NOT NULL DEFAULT 2 CHECK (annual_months_free BETWEEN 0 AND 11),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);
INSERT INTO public.billing_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- Assinatura por empresa
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
    company_id UUID PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'TRIAL' CHECK (status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELED')),
    is_exempt BOOLEAN NOT NULL DEFAULT FALSE,
    trial_ends_at TIMESTAMPTZ,
    grace_until TIMESTAMPTZ,
    billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY' CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
    custom_price_cents INTEGER CHECK (custom_price_cents IS NULL OR custom_price_cents >= 0),
    billing_email TEXT,
    asaas_customer_id TEXT,
    asaas_subscription_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cobrancas (preenchidas pelo webhook do gateway na Fase 2)
CREATE TABLE IF NOT EXISTS public.billing_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    gateway_payment_id TEXT UNIQUE,
    amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL,
    due_date DATE,
    paid_at TIMESTAMPTZ,
    invoice_url TEXT,
    employees_billed INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_company ON public.billing_invoices(company_id, created_at DESC);

-- Eventos do gateway ja processados (idempotencia). Sem policy: so service_role.
CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
    id TEXT PRIMARY KEY,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.billing_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;

-- dono da plataforma COM MFA
CREATE OR REPLACE FUNCTION public.is_platform_owner_mfa()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_platform_owner) AND public.mfa_satisfied();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

DROP POLICY IF EXISTS "billing_settings_select_policy" ON public.billing_settings;
DROP POLICY IF EXISTS "billing_settings_owner_write_policy" ON public.billing_settings;
CREATE POLICY "billing_settings_select_policy" ON public.billing_settings FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "billing_settings_owner_write_policy" ON public.billing_settings FOR UPDATE
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());

-- A propria empresa le a assinatura mesmo BLOQUEADA (por isso nao usa current_user_company_id())
DROP POLICY IF EXISTS "subscriptions_select_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_owner_write_policy" ON public.subscriptions;
CREATE POLICY "subscriptions_select_policy" ON public.subscriptions FOR SELECT
    USING (company_id = (SELECT company_id FROM public.profiles WHERE id = auth.uid()) OR public.is_platform_owner_mfa());
CREATE POLICY "subscriptions_owner_write_policy" ON public.subscriptions FOR ALL
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());

DROP POLICY IF EXISTS "billing_invoices_select_policy" ON public.billing_invoices;
CREATE POLICY "billing_invoices_select_policy" ON public.billing_invoices FOR SELECT
    USING (
        (company_id = (SELECT company_id FROM public.profiles WHERE id = auth.uid()) AND public.is_admin_rh())
        OR public.is_platform_owner_mfa()
    );

-- auditoria das mudancas de preco/assinatura
CREATE OR REPLACE FUNCTION public.audit_billing_settings()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details)
    SELECT p.company_id, p.id, p.email, 'UPDATE', 'billing_settings', 'Precos/regras de cobranca da plataforma alterados'
    FROM public.profiles p WHERE p.id = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
DROP TRIGGER IF EXISTS trg_audit_billing_settings ON public.billing_settings;
CREATE TRIGGER trg_audit_billing_settings AFTER UPDATE ON public.billing_settings
    FOR EACH ROW EXECUTE FUNCTION public.audit_billing_settings();
DROP TRIGGER IF EXISTS trg_audit_subscriptions ON public.subscriptions;
CREATE TRIGGER trg_audit_subscriptions AFTER INSERT OR UPDATE OR DELETE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.log_audit_change();

-- ------------------------------------------------------------------------------
-- Preco mensal (em centavos) para N colaboradores ativos
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compute_monthly_price_cents(p_employees INTEGER, p_company_id UUID DEFAULT NULL)
RETURNS INTEGER AS $$
DECLARE
    s public.billing_settings%ROWTYPE;
    v_custom INTEGER;
    v_total BIGINT;
BEGIN
    IF p_company_id IS NOT NULL THEN
        SELECT custom_price_cents INTO v_custom FROM public.subscriptions WHERE company_id = p_company_id;
        IF v_custom IS NOT NULL THEN RETURN v_custom; END IF;
    END IF;

    SELECT * INTO s FROM public.billing_settings WHERE id;
    v_total := s.min_price_cents;

    IF p_employees > s.min_included_employees THEN
        SELECT v_total + COALESCE(SUM(
            GREATEST(0, LEAST(p_employees, COALESCE((t->>'to')::int, p_employees)) - (t->>'from')::int + 1)
            * (t->>'price_cents')::bigint), 0)
        INTO v_total
        FROM jsonb_array_elements(s.tiers) t;
    END IF;

    RETURN v_total::int;
END;
$$ LANGUAGE plpgsql STABLE SET search_path = public;  -- INVOKER: a RLS de subscriptions vale

CREATE OR REPLACE FUNCTION public.active_employee_count(p_company_id UUID)
RETURNS INTEGER AS $$
    SELECT count(*)::int FROM public.profiles
    WHERE company_id = p_company_id AND is_active AND NOT is_platform_owner;
$$ LANGUAGE sql STABLE SET search_path = public;  -- INVOKER: a RLS de profiles vale

-- ------------------------------------------------------------------------------
-- Bloqueio
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.company_blocked(p_company_id UUID)
RETURNS BOOLEAN AS $$
    SELECT COALESCE((
        SELECT CASE
            WHEN sub.is_exempt THEN FALSE
            WHEN sub.status = 'ACTIVE' THEN FALSE
            WHEN sub.status = 'TRIAL' THEN sub.trial_ends_at IS NULL OR NOW() > sub.trial_ends_at
            WHEN sub.status = 'PAST_DUE' THEN sub.grace_until IS NULL OR NOW() > sub.grace_until
            ELSE TRUE  -- SUSPENDED / CANCELED
        END
        FROM public.subscriptions sub WHERE sub.company_id = p_company_id
    ), FALSE);  -- empresa sem registro de assinatura nao e bloqueada (legado)
$$ LANGUAGE sql STABLE SET search_path = public;  -- INVOKER: so enxerga a assinatura da propria empresa

-- Versao interna (DEFINER) usada so pela RLS: nao expor a chamadas diretas
CREATE OR REPLACE FUNCTION public.company_blocked_internal(p_company_id UUID)
RETURNS BOOLEAN AS $$
    SELECT COALESCE((
        SELECT CASE
            WHEN sub.is_exempt THEN FALSE
            WHEN sub.status = 'ACTIVE' THEN FALSE
            WHEN sub.status = 'TRIAL' THEN sub.trial_ends_at IS NULL OR NOW() > sub.trial_ends_at
            WHEN sub.status = 'PAST_DUE' THEN sub.grace_until IS NULL OR NOW() > sub.grace_until
            ELSE TRUE
        END
        FROM public.subscriptions sub WHERE sub.company_id = p_company_id
    ), FALSE);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.company_blocked_internal(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner AND public.mfa_satisfied()),
        (SELECT CASE WHEN p.is_platform_owner OR NOT public.company_blocked_internal(p.company_id) THEN p.company_id END
           FROM public.profiles p WHERE p.id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Estado da assinatura da propria empresa (funciona mesmo bloqueada)
CREATE OR REPLACE FUNCTION public.my_subscription_status()
RETURNS JSONB AS $$
DECLARE
    v_company UUID;
    sub public.subscriptions%ROWTYPE;
    v_emp INTEGER;
    v_blocked BOOLEAN;
BEGIN
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RETURN NULL; END IF;

    SELECT * INTO sub FROM public.subscriptions WHERE company_id = v_company;
    IF sub.company_id IS NULL THEN
        RETURN jsonb_build_object('status', 'NONE', 'blocked', FALSE, 'exempt', TRUE);
    END IF;

    v_emp := public.active_employee_count(v_company);
    v_blocked := public.company_blocked_internal(v_company);

    RETURN jsonb_build_object(
        'status', sub.status,
        'exempt', sub.is_exempt,
        'blocked', v_blocked,
        'trial_ends_at', sub.trial_ends_at,
        'grace_until', sub.grace_until,
        'billing_cycle', sub.billing_cycle,
        'employees', v_emp,
        'monthly_price_cents', public.compute_monthly_price_cents(v_emp, v_company)
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Visao geral para o dono da plataforma
CREATE OR REPLACE FUNCTION public.owner_billing_overview()
RETURNS TABLE (
    company_id UUID, nome_fantasia TEXT, status TEXT, is_exempt BOOLEAN, blocked BOOLEAN,
    trial_ends_at TIMESTAMPTZ, grace_until TIMESTAMPTZ, billing_cycle TEXT, custom_price_cents INTEGER,
    employees INTEGER, monthly_price_cents INTEGER
) AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.nome_fantasia::text, sub.status, sub.is_exempt, public.company_blocked_internal(c.id),
               sub.trial_ends_at, sub.grace_until, sub.billing_cycle, sub.custom_price_cents,
               public.active_employee_count(c.id), public.compute_monthly_price_cents(public.active_employee_count(c.id), c.id)
        FROM public.companies c
        LEFT JOIN public.subscriptions sub ON sub.company_id = c.id
        ORDER BY c.nome_fantasia;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Toda empresa nova nasce em TESTE GRATIS
CREATE OR REPLACE FUNCTION public.create_trial_subscription()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.subscriptions (company_id, status, trial_ends_at)
    VALUES (NEW.id, 'TRIAL', NOW() + make_interval(days => (SELECT trial_days FROM public.billing_settings WHERE id)))
    ON CONFLICT (company_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
DROP TRIGGER IF EXISTS trg_create_trial_subscription ON public.companies;
CREATE TRIGGER trg_create_trial_subscription AFTER INSERT ON public.companies
    FOR EACH ROW EXECUTE FUNCTION public.create_trial_subscription();

-- Empresas ja existentes: a do dono da plataforma e ISENTA; as demais entram em teste gratis
INSERT INTO public.subscriptions (company_id, status, is_exempt, trial_ends_at)
SELECT c.id,
       'TRIAL',
       EXISTS (SELECT 1 FROM public.profiles p WHERE p.company_id = c.id AND p.is_platform_owner),
       NOW() + make_interval(days => (SELECT trial_days FROM public.billing_settings WHERE id))
FROM public.companies c
ON CONFLICT (company_id) DO NOTHING;

REVOKE ALL ON FUNCTION public.compute_monthly_price_cents(INTEGER, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.active_employee_count(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.company_blocked(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.my_subscription_status() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_billing_overview() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_platform_owner_mfa() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_monthly_price_cents(INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.active_employee_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_blocked(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_subscription_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_billing_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_owner_mfa() TO authenticated;
