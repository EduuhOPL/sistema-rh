-- ==============================================================================
-- Remove a EMPRESA DE DEMONSTRACAO (criada por seed_demo_company.sql) e TODOS os seus dados.
-- Seguro: so apaga a empresa com o CNPJ ficticio 45.000.001/0001-74 e o nome "(DEMO)".
-- ==============================================================================
DO $$
DECLARE co UUID;
BEGIN
    SELECT id INTO co FROM public.companies
    WHERE cnpj = '45.000.001/0001-74' AND nome_fantasia = 'Empresa Demonstração (DEMO)';
    IF co IS NULL THEN
        RAISE EXCEPTION 'Empresa de demonstracao nao encontrada (ja removida?).';
    END IF;

    DELETE FROM public.user_trainings      WHERE company_id = co;
    DELETE FROM public.trainings           WHERE company_id = co;
    DELETE FROM public.employee_benefits   WHERE company_id = co;
    DELETE FROM public.benefits_catalog    WHERE company_id = co;
    DELETE FROM public.vacation_requests   WHERE company_id = co;
    DELETE FROM public.pdi_goals           WHERE company_id = co;
    DELETE FROM public.evaluations         WHERE company_id = co;
    DELETE FROM public.climate_surveys     WHERE company_id = co;
    DELETE FROM public.job_openings        WHERE company_id = co;
    DELETE FROM public.time_adjustments    WHERE company_id = co;
    DELETE FROM public.time_logs           WHERE company_id = co;
    DELETE FROM public.audit_logs          WHERE company_id = co;
    DELETE FROM public.employee_feedbacks  WHERE company_id = co;
    DELETE FROM public.profiles            WHERE company_id = co;
    DELETE FROM public.companies           WHERE id = co;   -- subscriptions e demais caem em cascata
END $$;
