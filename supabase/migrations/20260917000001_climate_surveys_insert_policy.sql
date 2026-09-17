-- ==============================================================================
-- MIGRATION: 20260917000001_climate_surveys_insert_policy.sql
-- Descrição: 20260826000001_fix_rls_anonymous_bypass.sql recriou
--            climate_surveys_tenant_policy como FOR SELECT (era FOR ALL antes),
--            provavelmente por engano ao remover o bypass anônimo - nenhuma
--            outra tabela daquela migração foi restringida dessa forma. Sem
--            política de INSERT, nenhum colaborador consegue responder a
--            pesquisa de clima/eNPS ("new row violates row-level security
--            policy for table climate_surveys"), descoberto ao vivo.
-- ==============================================================================

DROP POLICY IF EXISTS "climate_surveys_insert_policy" ON public.climate_surveys;

CREATE POLICY "climate_surveys_insert_policy" ON public.climate_surveys
    FOR INSERT WITH CHECK (company_id = public.current_user_company_id());
