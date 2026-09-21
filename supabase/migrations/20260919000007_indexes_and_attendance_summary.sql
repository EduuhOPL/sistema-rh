-- ==============================================================================
-- MIGRATION: 20260919000007_indexes_and_attendance_summary.sql
-- Origem: PLANO_CORRECAO_PRONTIDAO_SAAS.md, item 2.8 (paginacao e indices).
--
-- 1) Indices que faltavam para consultas reais do sistema. O mais importante e
--    time_logs(user_id, timestamp DESC, created_at DESC): o trigger de integridade
--    do ponto consulta a ultima batida DO USUARIO a cada registro, e o indice
--    existente comeca por company_id (nao serve para essa consulta).
-- 2) attendance_summary: o People Analytics baixava todas as batidas do mes para o
--    navegador (truncadas em 1000 linhas pelo PostgREST, resultado errado em empresas
--    maiores). Agora a agregacao roda no banco. SECURITY INVOKER: a RLS de time_logs
--    continua valendo (gestao/RH veem a empresa; colaborador so as proprias).
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_time_logs_user_ts ON public.time_logs(user_id, timestamp DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_time_adjustments_user_date ON public.time_adjustments(user_id, target_date);
CREATE INDEX IF NOT EXISTS idx_evaluations_evaluated ON public.evaluations(evaluated_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_company ON public.evaluations(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pdi_goals_user ON public.pdi_goals(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_user ON public.vacation_requests(user_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_company_status ON public.vacation_requests(company_id, status);
CREATE INDEX IF NOT EXISTS idx_payslips_user ON public.payslips(user_id, reference_year DESC, reference_month DESC);
CREATE INDEX IF NOT EXISTS idx_payslip_items_payslip ON public.payslip_items(payslip_id);
CREATE INDEX IF NOT EXISTS idx_documents_user ON public.documents(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_employee_benefits_company ON public.employee_benefits(company_id, status);
CREATE INDEX IF NOT EXISTS idx_candidate_applications_company ON public.candidate_applications(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_candidate_applications_email ON public.candidate_applications(lower(candidate_email));
CREATE INDEX IF NOT EXISTS idx_data_subject_requests_subject ON public.data_subject_requests(subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON public.profiles(company_id, is_active) WHERE is_platform_owner = FALSE;

CREATE OR REPLACE FUNCTION public.attendance_summary(p_start TIMESTAMPTZ, p_end TIMESTAMPTZ)
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = public
AS $$
    WITH logs AS (
        SELECT l.user_id, l.type, l.timestamp
        FROM public.time_logs l
        JOIN public.profiles p ON p.id = l.user_id AND p.is_active AND NOT p.is_platform_owner
        WHERE l.timestamp >= p_start AND l.timestamp < p_end
    ),
    days AS (
        SELECT user_id,
               min(timestamp) FILTER (WHERE type = 'ENTRADA') AS entrada,
               max(timestamp) FILTER (WHERE type = 'SAIDA') AS saida
        FROM logs
        GROUP BY user_id, (timestamp AT TIME ZONE 'UTC')::date
    ),
    weekdays AS (
        SELECT extract(dow FROM timestamp AT TIME ZONE 'UTC')::int AS dow,
               count(*) AS punches,
               count(DISTINCT user_id) AS users
        FROM logs
        GROUP BY 1
    )
    SELECT jsonb_build_object(
        'total_punches', (SELECT count(*) FROM logs),
        'unique_users', (SELECT count(DISTINCT user_id) FROM logs),
        'registered_hours', COALESCE((
            SELECT sum(extract(epoch FROM (saida - entrada)) / 3600.0)
            FROM days WHERE entrada IS NOT NULL AND saida IS NOT NULL AND saida > entrada), 0),
        'weekday', COALESCE((
            SELECT jsonb_agg(jsonb_build_object('dow', dow, 'punches', punches, 'users', users)) FROM weekdays), '[]'::jsonb)
    );
$$;
REVOKE ALL ON FUNCTION public.attendance_summary(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_summary(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
