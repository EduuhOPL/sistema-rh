-- ==============================================================================
-- MIGRATION: 20260916000001_profiles_insert_update_policy.sql
-- Descrição: profiles_tenant_policy (20260826000001_fix_rls_anonymous_bypass.sql)
--            cobre apenas SELECT — não existe nenhuma política de INSERT/UPDATE
--            em public.profiles. Isso bloqueia com "new row violates row-level
--            security policy" a Admissão Digital, a aprovação na Mesa de
--            Validação de RH e a edição/realocação de colaboradores no
--            Organograma. Escopo restrito a gestor/RH_ADMIN da própria empresa
--            (nenhum fluxo atual depende de autoedição pelo próprio
--            colaborador, então não abrimos essa porta).
-- ==============================================================================

DROP POLICY IF EXISTS "profiles_insert_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles;

CREATE POLICY "profiles_insert_policy" ON public.profiles
    FOR INSERT WITH CHECK (
        company_id = public.current_user_company_id()
        AND public.is_manager_or_admin()
    );

CREATE POLICY "profiles_update_policy" ON public.profiles
    FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
