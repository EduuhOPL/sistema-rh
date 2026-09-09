-- ==============================================================================
-- MIGRATION: 20260909000003_tighten_rls_owner_or_admin.sql
-- Descrição: documents, vacation_requests, employee_benefits e
--            diversity_demographics liberavam leitura/escrita para
--            "qualquer um da mesma empresa" — um colaborador comum
--            conseguia ler o dossiê, a solicitação de férias ou a adesão de
--            benefício de um colega via chamada direta à API, mesmo sem
--            nenhum botão na UI para isso. Aperta para "dono do registro OU
--            gestor/RH_ADMIN da empresa".
--
--            diversity_demographics é o caso mais sensível (autodeclaração
--            voluntária de gênero/raça/PCD): INSERT/UPDATE ficam
--            estritamente restritos ao próprio dono (nem RH preenche em
--            nome de outro colaborador — quebraria o caráter voluntário).
--            Os indicadores agregados que a tela mostra para todo mundo
--            (não só RH) passam a vir da função get_diversity_metrics_rows,
--            que devolve linhas SEM user_id/nome — anonimizadas de verdade,
--            não só "escondidas na tela".
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('GESTOR', 'RH_ADMIN')
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- documents (Prontuário Digital)
DROP POLICY IF EXISTS "documents_tenant_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_owner_or_admin_policy" ON public.documents;
CREATE POLICY "documents_owner_or_admin_policy" ON public.documents FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

-- vacation_requests
DROP POLICY IF EXISTS "vacation_requests_policy" ON public.vacation_requests;
CREATE POLICY "vacation_requests_owner_or_admin_policy" ON public.vacation_requests FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

-- employee_benefits
DROP POLICY IF EXISTS "employee_benefits_policy" ON public.employee_benefits;
CREATE POLICY "employee_benefits_owner_or_admin_policy" ON public.employee_benefits FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

-- diversity_demographics: SELECT permite RH_ADMIN (fins de conformidade/LGPD);
-- INSERT/UPDATE ficam travados no próprio dono, sem exceção de admin.
DROP POLICY IF EXISTS "diversity_policy" ON public.diversity_demographics;
CREATE POLICY "diversity_select_policy" ON public.diversity_demographics FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_admin_rh()));
CREATE POLICY "diversity_insert_policy" ON public.diversity_demographics FOR INSERT
    WITH CHECK (company_id = public.current_user_company_id() AND user_id = auth.uid());
CREATE POLICY "diversity_update_policy" ON public.diversity_demographics FOR UPDATE
    USING (company_id = public.current_user_company_id() AND user_id = auth.uid())
    WITH CHECK (company_id = public.current_user_company_id() AND user_id = auth.uid());

-- Linhas anonimizadas (sem user_id) para os indicadores agregados de D&I,
-- que continuam visíveis a qualquer colaborador da empresa — a nova RLS
-- acima bloqueia a leitura das linhas brutas de colegas, então a tela
-- passa a consumir esta função em vez da tabela diretamente.
CREATE OR REPLACE FUNCTION public.get_diversity_metrics_rows()
RETURNS TABLE (
    gender_identity VARCHAR(50),
    race_ethnicity VARCHAR(50),
    is_pcd BOOLEAN,
    role user_role_enum,
    base_salary NUMERIC(10,2)
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT d.gender_identity, d.race_ethnicity, d.is_pcd, p.role, p.base_salary
    FROM public.diversity_demographics d
    JOIN public.profiles p ON p.id = d.user_id
    WHERE d.company_id = public.current_user_company_id();
$$;
