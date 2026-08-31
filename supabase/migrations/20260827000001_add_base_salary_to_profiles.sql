-- ==============================================================================
-- MIGRATION: 20260827000001_add_base_salary_to_profiles.sql
-- Descrição: Garante a existência das colunas base_salary e dependents_count na
--            tabela public.profiles para integração com cálculo de folha e eSocial.
-- ==============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS base_salary NUMERIC(10,2) DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS dependents_count INTEGER DEFAULT 0;

-- Atualiza valores padrão para perfis de demonstração caso estejam zerados
UPDATE public.profiles
SET base_salary = CASE
    WHEN cargo ILIKE '%Diretor%' OR role = 'RH_ADMIN' THEN 16000.00
    WHEN cargo ILIKE '%Gerente%' OR role = 'GESTOR' THEN 14000.00
    WHEN cargo ILIKE '%Sênior%' OR cargo ILIKE '%Senior%' THEN 12500.00
    WHEN cargo ILIKE '%Pleno%' OR cargo ILIKE '%Designer%' THEN 8200.00
    WHEN cargo ILIKE '%Analista%' OR cargo ILIKE '%Júnior%' THEN 5400.00
    ELSE 5000.00
END
WHERE base_salary IS NULL OR base_salary = 0.00;
