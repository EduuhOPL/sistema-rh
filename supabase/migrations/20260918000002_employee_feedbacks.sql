-- ==============================================================================
-- MIGRATION: 20260918000002_employee_feedbacks.sql
-- Descrição: Registro continuo de feedbacks/anotacoes de gestao sobre cada
--            colaborador. VISIVEL SOMENTE para GESTOR/RH_ADMIN da empresa:
--            nenhuma policy de leitura para o proprio colaborador.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.employee_feedbacks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    category VARCHAR(30) NOT NULL DEFAULT 'GERAL'
        CHECK (category IN ('POSITIVO', 'DESENVOLVIMENTO', 'ATENCAO', 'GERAL')),
    content TEXT NOT NULL CHECK (length(btrim(content)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employee_feedbacks_employee ON public.employee_feedbacks(employee_id, created_at DESC);

ALTER TABLE public.employee_feedbacks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "employee_feedbacks_select_policy" ON public.employee_feedbacks;
DROP POLICY IF EXISTS "employee_feedbacks_insert_policy" ON public.employee_feedbacks;
DROP POLICY IF EXISTS "employee_feedbacks_delete_policy" ON public.employee_feedbacks;

CREATE POLICY "employee_feedbacks_select_policy" ON public.employee_feedbacks
    FOR SELECT USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "employee_feedbacks_insert_policy" ON public.employee_feedbacks
    FOR INSERT WITH CHECK (
        company_id = public.current_user_company_id()
        AND public.is_manager_or_admin()
        AND author_id = auth.uid()
    );
-- Sem UPDATE: feedback e registro historico. Apagar: so o autor ou RH_ADMIN.
CREATE POLICY "employee_feedbacks_delete_policy" ON public.employee_feedbacks
    FOR DELETE USING (
        company_id = public.current_user_company_id()
        AND (author_id = auth.uid() OR public.is_admin_rh())
    );
