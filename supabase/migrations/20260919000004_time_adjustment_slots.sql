-- ==============================================================================
-- MIGRATION: 20260919000004_time_adjustment_slots.sql
-- Descricao: Tratamento de ponto (Portaria 671) sem batida retroativa.
--
-- Problema: o tratamento aprovado tentava gravar uma batida no passado em
--           time_logs. O trigger de ponto recusa horario anterior a ultima
--           batida e, mesmo se aceitasse, quebraria a cadeia de hash. Como o
--           erro era engolido, o tratamento aprovado nunca alterava horas.
--
-- Novo desenho: as batidas originais ficam INTACTAS (imutaveis). O tratamento e
--           um registro proprio em time_adjustments (com o horario e a marcacao
--           que corrige: slot) e o espelho de ponto sobrepoe esse horario ao
--           calcular o dia. Original + tratamento ficam ambos auditaveis.
--
-- Regra de aprovacao: gestor, RH_ADMIN e dono da plataforma ajustam o ponto
--           (proprio ou de qualquer colaborador da empresa) e o ajuste ja
--           nasce aprovado. Colaborador so SOLICITA (PENDING) e precisa de
--           aprovacao de gestao/RH.
-- ==============================================================================

ALTER TABLE public.time_adjustments
    ADD COLUMN IF NOT EXISTS slot VARCHAR(12)
    CHECK (slot IN ('ENTRADA_1', 'SAIDA_1', 'ENTRADA_2', 'SAIDA_2', 'OUTRA'));

-- Ajustes antigos guardavam a marcacao apenas no inicio da justificativa: "[Entrada 1 (...)]: ..."
UPDATE public.time_adjustments SET slot = CASE
    WHEN justificativa LIKE '[Entrada 1%' THEN 'ENTRADA_1'
    WHEN justificativa LIKE '[Saída 1%'   THEN 'SAIDA_1'
    WHEN justificativa LIKE '[Entrada 2%' THEN 'ENTRADA_2'
    WHEN justificativa LIKE '[Saída 2%'   THEN 'SAIDA_2'
    WHEN justificativa LIKE '[Outra%'     THEN 'OUTRA'
END
WHERE slot IS NULL;

-- Nao ha mais batida retroativa
DROP FUNCTION IF EXISTS public.apply_time_adjustment(UUID, TIMESTAMPTZ, time_log_type_enum, TEXT);

-- Policies: colaborador solicita; gestao/RH/dono ajustam e aprovam sem aceite
DROP POLICY IF EXISTS "time_adjustments_insert_policy" ON public.time_adjustments;
DROP POLICY IF EXISTS "time_adjustments_review_policy" ON public.time_adjustments;

CREATE POLICY "time_adjustments_insert_policy" ON public.time_adjustments FOR INSERT
    WITH CHECK (
        company_id = public.current_user_company_id()
        AND (
            (user_id = auth.uid() AND status = 'PENDING')
            OR public.is_manager_or_admin()
        )
    );

CREATE POLICY "time_adjustments_review_policy" ON public.time_adjustments FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
