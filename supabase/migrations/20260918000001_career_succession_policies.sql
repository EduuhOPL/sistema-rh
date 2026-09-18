-- ==============================================================================
-- MIGRATION: 20260918000001_career_succession_policies.sql
-- Descrição: career_tracks, succession_plans, competencies e
--            employee_competencies tinham RLS habilitada e NENHUMA policy, ou
--            seja, negavam tudo (inclusive SELECT). A tela Carreira & Sucessão
--            mostrava "Nenhuma trilha cadastrada ainda" mascarando um bloqueio
--            total, e nao havia como cadastrar nada.
--            Escrita: gestor/RH_ADMIN da propria empresa (is_manager_or_admin).
--            Sucessao e competencias individuais sao sensiveis: leitura so por
--            gestor/RH_ADMIN (competencia individual: tambem o proprio dono).
-- ==============================================================================

DROP POLICY IF EXISTS "career_tracks_select_policy" ON public.career_tracks;
DROP POLICY IF EXISTS "career_tracks_write_policy" ON public.career_tracks;
DROP POLICY IF EXISTS "succession_plans_policy" ON public.succession_plans;
DROP POLICY IF EXISTS "competencies_select_policy" ON public.competencies;
DROP POLICY IF EXISTS "competencies_write_policy" ON public.competencies;
DROP POLICY IF EXISTS "employee_competencies_select_policy" ON public.employee_competencies;
DROP POLICY IF EXISTS "employee_competencies_write_policy" ON public.employee_competencies;

CREATE POLICY "career_tracks_select_policy" ON public.career_tracks
    FOR SELECT USING (company_id = public.current_user_company_id());
CREATE POLICY "career_tracks_write_policy" ON public.career_tracks
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "succession_plans_policy" ON public.succession_plans
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "competencies_select_policy" ON public.competencies
    FOR SELECT USING (company_id = public.current_user_company_id());
CREATE POLICY "competencies_write_policy" ON public.competencies
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "employee_competencies_select_policy" ON public.employee_competencies
    FOR SELECT USING (
        company_id = public.current_user_company_id()
        AND (user_id = auth.uid() OR public.is_manager_or_admin())
    );
CREATE POLICY "employee_competencies_write_policy" ON public.employee_competencies
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
