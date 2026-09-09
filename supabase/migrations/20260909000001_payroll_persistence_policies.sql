-- ==============================================================================
-- MIGRATION: 20260909000001_payroll_persistence_policies.sql
-- Descrição: payslip_items e esocial_events tinham RLS habilitado mas
--            NENHUMA policy definida — ou seja, todo insert ou select contra
--            essas 2 tabelas era negado por padrão (payroll_runs e payslips
--            já tinham policy própria). Isso nunca foi notado porque
--            PayrollScreen nunca persistia nada: calculava a folha em
--            memória e a transmissão ao eSocial era só um setTimeout
--            fingindo sucesso com um protocolo inventado. Agora que a Folha
--            grava de verdade, essas policies faltantes bloqueariam
--            qualquer gravação.
-- ==============================================================================

DROP POLICY IF EXISTS "payslip_items_policy" ON public.payslip_items;
CREATE POLICY "payslip_items_policy" ON public.payslip_items
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.payslips p
            WHERE p.id = payslip_items.payslip_id
            AND p.company_id = public.current_user_company_id()
        )
    );

DROP POLICY IF EXISTS "esocial_events_policy" ON public.esocial_events;
CREATE POLICY "esocial_events_policy" ON public.esocial_events
    FOR ALL USING (company_id = public.current_user_company_id());
