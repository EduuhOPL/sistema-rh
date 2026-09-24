-- ==============================================================================
-- MIGRATION: 20260924000003_operations_support_status_erasure.sql
-- Itens da analise da minuta do contrato:
--  4) Encerrar empresa: erase_company_data() apaga TODOS os dados de uma empresa cancelada (so service_role,
--     chamada pela Edge Function owner-companies apos MFA + confirmacao do CNPJ) e deixa uma lapide
--     (company_erasures) como prova do cumprimento da eliminacao (DPA, item 8).
--  5) Suporte no sistema: support_tickets (com prazo de 1a resposta) e "solicitar cancelamento" (categoria).
--  6) Avisos de manutencao/incidente: platform_announcements + active_announcements() (publico, sem dado pessoal).
-- (Item 7, monitoramento, e a Edge Function health, sem tabela.)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 4) Encerramento de empresa
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.company_erasures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL,            -- sem FK: a empresa deixa de existir
    nome_fantasia TEXT NOT NULL,
    cnpj TEXT NOT NULL,
    erased_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    erased_by_email TEXT,
    counts JSONB NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.company_erasures ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.company_erasures FROM authenticated, anon;
DROP POLICY IF EXISTS "company_erasures_owner_select" ON public.company_erasures;
CREATE POLICY "company_erasures_owner_select" ON public.company_erasures FOR SELECT USING (public.is_platform_owner_mfa());

-- So o service_role executa (Edge Function). Recusa a empresa do proprio dono e assinatura nao cancelada.
CREATE OR REPLACE FUNCTION public.erase_company_data(p_company_id UUID, p_actor_email TEXT DEFAULT NULL)
RETURNS JSONB AS $$
DECLARE
    v_co public.companies%ROWTYPE;
    v_status TEXT;
    v_users UUID[];
    v_counts JSONB := '{}'::jsonb;
    n INT;
BEGIN
    SELECT * INTO v_co FROM public.companies WHERE id = p_company_id;
    IF v_co.id IS NULL THEN RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002'; END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE company_id = p_company_id AND is_platform_owner) THEN
        RAISE EXCEPTION 'Esta e a empresa do dono da plataforma: nao pode ser apagada.' USING ERRCODE = '42501';
    END IF;
    SELECT status INTO v_status FROM public.subscriptions WHERE company_id = p_company_id;
    IF v_status IS DISTINCT FROM 'CANCELED' THEN
        RAISE EXCEPTION 'Cancele a assinatura da empresa antes de encerrar (status atual: %).', COALESCE(v_status, 'sem assinatura')
            USING ERRCODE = '42501';
    END IF;

    SELECT COALESCE(array_agg(id), ARRAY[]::uuid[]) INTO v_users FROM public.profiles WHERE company_id = p_company_id;

    -- ordem: os vinculos RESTRICT primeiro; o resto cai em cascata com a empresa
    DELETE FROM public.data_subject_requests WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('solicitacoes_lgpd', n);
    DELETE FROM public.employee_feedbacks   WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('feedbacks', n);
    DELETE FROM public.user_trainings       WHERE company_id = p_company_id;
    DELETE FROM public.trainings            WHERE company_id = p_company_id;
    DELETE FROM public.pdi_goals            WHERE company_id = p_company_id;
    DELETE FROM public.evaluations          WHERE company_id = p_company_id;
    DELETE FROM public.climate_surveys      WHERE company_id = p_company_id;
    DELETE FROM public.documents            WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('documentos', n);
    DELETE FROM public.time_adjustments     WHERE company_id = p_company_id;
    DELETE FROM public.time_logs            WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('registros_de_ponto', n);
    DELETE FROM public.profiles             WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('colaboradores', n);
    DELETE FROM public.companies            WHERE id = p_company_id;         -- cascata: assinatura, faturas, folha, auditoria, etc.

    INSERT INTO public.company_erasures (company_id, nome_fantasia, cnpj, erased_by_email, counts)
    VALUES (p_company_id, v_co.nome_fantasia, v_co.cnpj, p_actor_email, v_counts);

    RETURN jsonb_build_object('user_ids', to_jsonb(v_users), 'counts', v_counts);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.erase_company_data(UUID, TEXT) FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------
-- 5) Suporte dentro do sistema
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('DUVIDA', 'INCIDENTE', 'CANCELAMENTO', 'OUTRO')),
    subject TEXT NOT NULL CHECK (length(subject) BETWEEN 3 AND 150),
    message TEXT NOT NULL CHECK (length(message) BETWEEN 3 AND 4000),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
    first_response_due_at TIMESTAMPTZ NOT NULL,
    owner_response TEXT,
    responded_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_company ON public.support_tickets(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_open ON public.support_tickets(status, first_response_due_at) WHERE status <> 'RESOLVED';
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.support_tickets FROM authenticated, anon;

-- quem abriu, o RH da empresa e o dono da plataforma leem
DROP POLICY IF EXISTS "support_tickets_select" ON public.support_tickets;
CREATE POLICY "support_tickets_select" ON public.support_tickets FOR SELECT
    USING ((company_id = public.current_user_company_id() AND (created_by = auth.uid() OR public.is_admin_rh()))
           OR public.is_platform_owner_mfa());

-- Abre chamado (gestor ou RH). Empresa bloqueada por inadimplencia tambem pode: e como ela fala com voce.
-- Prazo de 1a resposta: incidente 4h, demais 2 dias (corridos; o SLA do contrato fala em horas UTEIS).
CREATE OR REPLACE FUNCTION public.create_support_ticket(p_category TEXT, p_subject TEXT, p_message TEXT)
RETURNS UUID AS $$
DECLARE v_company UUID; v_id UUID;
BEGIN
    IF NOT public.is_manager_or_admin() THEN
        RAISE EXCEPTION 'Apenas gestor ou RH (com MFA) abre chamados.' USING ERRCODE = '42501';
    END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    INSERT INTO public.support_tickets (company_id, created_by, category, subject, message, first_response_due_at)
    VALUES (v_company, auth.uid(), p_category, trim(p_subject), trim(p_message),
            clock_timestamp() + CASE WHEN p_category = 'INCIDENTE' THEN interval '4 hours' ELSE interval '2 days' END)
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Dono responde / muda o status
CREATE OR REPLACE FUNCTION public.owner_respond_ticket(p_id UUID, p_response TEXT, p_status TEXT)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    IF p_status NOT IN ('OPEN', 'IN_PROGRESS', 'RESOLVED') THEN
        RAISE EXCEPTION 'Status invalido.' USING ERRCODE = '22023';
    END IF;
    UPDATE public.support_tickets
       SET owner_response = COALESCE(NULLIF(trim(p_response), ''), owner_response),
           responded_at = CASE WHEN NULLIF(trim(p_response), '') IS NOT NULL THEN clock_timestamp() ELSE responded_at END,
           status = p_status,
           resolved_at = CASE WHEN p_status = 'RESOLVED' THEN clock_timestamp() ELSE NULL END
     WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 6) Avisos de manutencao / incidente
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kind TEXT NOT NULL CHECK (kind IN ('MAINTENANCE', 'INCIDENT', 'INFO')),
    title TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
    body TEXT NOT NULL CHECK (length(body) BETWEEN 3 AND 1000),
    starts_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    ends_at TIMESTAMPTZ,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "platform_announcements_owner_all" ON public.platform_announcements;
CREATE POLICY "platform_announcements_owner_all" ON public.platform_announcements FOR ALL
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());
REVOKE ALL ON public.platform_announcements FROM anon;

-- Publico (pagina de status e banner): so avisos que ainda nao terminaram; nenhum dado pessoal.
CREATE OR REPLACE FUNCTION public.active_announcements()
RETURNS TABLE (id UUID, kind TEXT, title TEXT, body TEXT, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ) AS $$
    SELECT a.id, a.kind, a.title, a.body, a.starts_at, a.ends_at
    FROM public.platform_announcements a
    WHERE a.ends_at IS NULL OR a.ends_at > clock_timestamp()
    ORDER BY a.starts_at;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.create_support_ticket(TEXT, TEXT, TEXT), public.owner_respond_ticket(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_support_ticket(TEXT, TEXT, TEXT), public.owner_respond_ticket(UUID, TEXT, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.active_announcements() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.active_announcements() TO anon, authenticated;
