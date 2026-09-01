-- ==============================================================================
-- MIGRATION: 20260901000003_vacation_requests.sql
-- Descrição: Tabela de solicitações de férias (VacationManagementScreen usava
--            só mock local, sem nenhuma tabela real). Saldo e risco de
--            vencimento (Art. 134/145 CLT) são calculados na aplicação a
--            partir de profiles.data_admissao + histórico de solicitações
--            aprovadas nesta tabela.
-- ==============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vacation_status_enum') THEN
        CREATE TYPE vacation_status_enum AS ENUM ('PENDENTE', 'APROVADO', 'EM_GOZO', 'CONCLUIDO', 'RECUSADO');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.vacation_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_count INTEGER NOT NULL,
    abono_pecuniario BOOLEAN NOT NULL DEFAULT FALSE,
    advance_thirteenth BOOLEAN NOT NULL DEFAULT FALSE,
    status vacation_status_enum NOT NULL DEFAULT 'PENDENTE',
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vacation_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vacation_requests_policy" ON public.vacation_requests;
CREATE POLICY "vacation_requests_policy" ON public.vacation_requests
    FOR ALL USING (company_id = public.current_user_company_id());
