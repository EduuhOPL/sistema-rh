-- ==============================================================================
-- MIGRATION: 20260831000002_companies_update_policy.sql
-- Descrição: A política de RLS de companies só permitia SELECT — nenhum
--            RH_ADMIN conseguia salvar as configurações da própria empresa
--            (CompanySettingsScreen). Adiciona UPDATE restrito ao RH_ADMIN
--            da própria empresa.
-- ==============================================================================

DROP POLICY IF EXISTS "companies_update_policy" ON public.companies;

CREATE POLICY "companies_update_policy" ON public.companies
    FOR UPDATE
    USING (id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (id = public.current_user_company_id() AND public.is_admin_rh());
