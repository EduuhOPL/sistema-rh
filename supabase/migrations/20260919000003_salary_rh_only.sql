-- ==============================================================================
-- MIGRATION: 20260919000003_salary_rh_only.sql
-- Descricao: Salario base passa a ser visivel so para o proprio usuario e
--            RH_ADMIN (antes: qualquer gestor via profiles_detail). CPF e demais
--            dados cadastrais continuam para gestor/RH.
-- ==============================================================================
CREATE OR REPLACE VIEW public.profiles_detail WITH (security_barrier = true) AS
SELECT
    p.id, p.company_id, p.full_name, p.email, p.role, p.cargo, p.departamento,
    p.gestor_id, p.data_admissao, p.is_platform_owner, p.is_active, p.created_at, p.updated_at,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.cpf END AS cpf,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.birth_date END AS birth_date,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.rg_number END AS rg_number,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.mother_name END AS mother_name,
    CASE WHEN p.id = auth.uid() OR public.is_admin_rh() THEN p.base_salary END AS base_salary,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.dependents_count END AS dependents_count
FROM public.profiles p
WHERE p.company_id = public.current_user_company_id() OR p.id = auth.uid();
