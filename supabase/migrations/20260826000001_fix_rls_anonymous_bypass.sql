-- ==============================================================================
-- MIGRATION: 20260826000001_fix_rls_anonymous_bypass.sql
-- Descrição: Correção crítica de segurança RLS: Remoção da cláusula 
--            'OR auth.uid() IS NULL' de todas as políticas de segurança.
--            Previne acesso não autenticado via chave anônima (anon key).
-- ==============================================================================

-- 1. Dropar políticas com bypass nas tabelas de core, ponto e documentos
DROP POLICY IF EXISTS "companies_tenant_policy" ON public.companies;
DROP POLICY IF EXISTS "companies_policy" ON public.companies;
DROP POLICY IF EXISTS "profiles_tenant_policy" ON public.profiles;
DROP POLICY IF EXISTS "profiles_policy" ON public.profiles;
DROP POLICY IF EXISTS "time_logs_tenant_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_select_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_insert_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_update_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_delete_policy" ON public.time_logs;
DROP POLICY IF EXISTS "documents_tenant_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_select_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_insert_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_update_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_delete_policy" ON public.documents;
DROP POLICY IF EXISTS "time_adjustments_tenant_policy" ON public.time_adjustments;
DROP POLICY IF EXISTS "climate_surveys_tenant_policy" ON public.climate_surveys;
DROP POLICY IF EXISTS "jobs_tenant_policy" ON public.background_jobs;
DROP POLICY IF EXISTS "background_jobs_policy" ON public.background_jobs;
DROP POLICY IF EXISTS "job_openings_policy" ON public.job_openings;
DROP POLICY IF EXISTS "candidate_applications_policy" ON public.candidate_applications;
DROP POLICY IF EXISTS "payroll_runs_policy" ON public.payroll_runs;
DROP POLICY IF EXISTS "payroll_policy" ON public.payroll_runs;
DROP POLICY IF EXISTS "payslips_policy" ON public.payslips;
DROP POLICY IF EXISTS "benefits_policy" ON public.benefits_catalog;
DROP POLICY IF EXISTS "diversity_policy" ON public.diversity_demographics;

-- 2. Garantir RLS habilitado em todas as tabelas sensíveis
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climate_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.benefits_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diversity_demographics ENABLE ROW LEVEL SECURITY;

-- 3. Recriar políticas Multi-Tenant estritas (Requer sessão autenticada com tenant)
CREATE POLICY "companies_tenant_policy" ON public.companies
    FOR SELECT USING (id = public.current_user_company_id());

CREATE POLICY "profiles_tenant_policy" ON public.profiles
    FOR SELECT USING (company_id = public.current_user_company_id());

CREATE POLICY "time_logs_tenant_policy" ON public.time_logs
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "documents_tenant_policy" ON public.documents
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "time_adjustments_tenant_policy" ON public.time_adjustments
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "climate_surveys_tenant_policy" ON public.climate_surveys
    FOR SELECT USING (company_id = public.current_user_company_id());

CREATE POLICY "jobs_tenant_policy" ON public.background_jobs
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "job_openings_policy" ON public.job_openings
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "candidate_applications_policy" ON public.candidate_applications
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "payroll_runs_policy" ON public.payroll_runs
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "payslips_policy" ON public.payslips
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "benefits_policy" ON public.benefits_catalog
    FOR ALL USING (company_id = public.current_user_company_id());

CREATE POLICY "diversity_policy" ON public.diversity_demographics
    FOR ALL USING (company_id = public.current_user_company_id());
