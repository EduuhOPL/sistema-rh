-- ==============================================================================
-- MIGRATION: 20260919000001_security_hardening.sql
-- Origem: PLANO_CORRECAO_PRONTIDAO_SAAS.md, itens 1.1, 1.3, 1.4, 1.6, 1.11 e 2.1.
--
-- 1.1  Funcoes do schema public deixam de ser executaveis por visitante (anon).
--      audit_time_log_chain e is_device_trusted passam a checar o chamador.
-- 1.3  Folha, eSocial, vagas, candidaturas e beneficios: policies por papel
--      (antes: FOR ALL por empresa = qualquer colaborador lia/escrevia tudo).
-- 1.4  Ponto: batidas so entram pelo RPC assinado (nada de INSERT/UPDATE/DELETE
--      direto); ajustes: colaborador so pede, gestor/RH aprova e nunca o proprio.
-- 1.6  Storage hr-documents: dono do arquivo ou gestor/RH.
-- 1.11 Avaliacoes, PDI e treinamentos: policies por papel (o schema.sql tinha
--      FOR ALL por empresa e as migracoes nao criavam nenhuma).
-- 2.1  audit_logs: gravacao so por RPC/trigger; UPDATE/DELETE bloqueados.
--
-- RECOMENDADO: aplicar primeiro em staging e rodar supabase/tests/isolation.sql.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1.1  Privilegios de execucao
-- ------------------------------------------------------------------------------
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Limite de tentativas de login e chamado ANTES da autenticacao: precisa de anon.
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, TEXT, INT, INT, INT) TO anon;

CREATE OR REPLACE FUNCTION public.audit_time_log_chain(p_user_id UUID)
RETURNS TABLE (
    log_id UUID,
    log_timestamp TIMESTAMPTZ,
    log_type time_log_type_enum,
    stored_signature_hash VARCHAR(64),
    computed_signature_hash VARCHAR(64),
    stored_previous_hash VARCHAR(64),
    expected_previous_hash VARCHAR(64),
    is_valid BOOLEAN,
    status_reason TEXT
) AS $$
DECLARE
    r RECORD;
    v_expected_prev TEXT := 'GENESIS_BLOCK_2026';
    v_recomputed TEXT;
    v_payload TEXT;
    v_block_valid BOOLEAN;
    v_reason TEXT;
BEGIN
    -- Apenas o proprio usuario ou gestor/RH da mesma empresa (antes: qualquer visitante)
    IF auth.uid() IS NULL OR NOT (
        p_user_id = auth.uid()
        OR (public.is_manager_or_admin() AND EXISTS (
            SELECT 1 FROM public.profiles WHERE id = p_user_id AND company_id = public.current_user_company_id()))
    ) THEN
        RAISE EXCEPTION 'Acesso negado.' USING ERRCODE = '42501';
    END IF;
    FOR r IN (
        SELECT *
        FROM public.time_logs
        WHERE user_id = p_user_id
        ORDER BY timestamp ASC, created_at ASC
    ) LOOP
        v_payload := r.id::text || '|' || 
                     r.user_id::text || '|' || 
                     r.type::text || '|' || 
                     to_char(r.timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || 
                     COALESCE(r.latitude, 0)::text || '|' || 
                     COALESCE(r.longitude, 0)::text || '|' || 
                     COALESCE(r.device_info, 'DEV_DEFAULT') || '|' || 
                     r.previous_hash;

        v_recomputed := encode(digest(v_payload, 'sha256'), 'hex');

        IF r.previous_hash != v_expected_prev THEN
            v_block_valid := FALSE;
            v_reason := 'Quebra de encadeamento: previous_hash não corresponde ao signature_hash anterior';
        ELSIF r.signature_hash != v_recomputed THEN
            v_block_valid := FALSE;
            v_reason := 'Assinatura inválida: signature_hash armazenado diverge do cálculo canônico SHA-256';
        ELSE
            v_block_valid := TRUE;
            v_reason := 'OK - Bloco íntegro e verificado';
        END IF;

        log_id := r.id;
        log_timestamp := r.timestamp;
        log_type := r.type;
        stored_signature_hash := r.signature_hash;
        computed_signature_hash := v_recomputed;
        stored_previous_hash := r.previous_hash;
        expected_previous_hash := v_expected_prev;
        is_valid := v_block_valid;
        status_reason := v_reason;
        RETURN NEXT;

        v_expected_prev := r.signature_hash;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_device_trusted(
    p_user_id UUID,
    p_fingerprint_hash TEXT
)
RETURNS BOOLEAN AS $$
    SELECT p_user_id = auth.uid() AND EXISTS (
        SELECT 1
        FROM public.user_trusted_devices
        WHERE user_id = p_user_id
          AND fingerprint_hash = p_fingerprint_hash
          AND is_trusted = TRUE
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ------------------------------------------------------------------------------
-- Remove TODAS as policies antigas das tabelas abaixo (nomes variam entre
-- migracoes e schema.sql) e recria por papel.
-- ------------------------------------------------------------------------------
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN
        SELECT policyname, tablename FROM pg_policies
        WHERE schemaname = 'public' AND tablename = ANY (ARRAY[
            'payroll_runs', 'payslips', 'payslip_items', 'esocial_events',
            'benefits_catalog', 'job_openings', 'candidate_applications',
            'time_logs', 'time_adjustments',
            'evaluations', 'pdi_goals', 'trainings', 'training_modules', 'user_trainings'
        ])
    LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
    END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 1.3  Folha e RH
-- ------------------------------------------------------------------------------
CREATE POLICY "payroll_runs_admin_policy" ON public.payroll_runs FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

CREATE POLICY "payslips_select_policy" ON public.payslips FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_admin_rh()));
CREATE POLICY "payslips_write_policy" ON public.payslips FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

CREATE POLICY "payslip_items_select_policy" ON public.payslip_items FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.payslips p
        WHERE p.id = payslip_items.payslip_id
          AND p.company_id = public.current_user_company_id()
          AND (p.user_id = auth.uid() OR public.is_admin_rh())
    ));
CREATE POLICY "payslip_items_write_policy" ON public.payslip_items FOR ALL
    USING (public.is_admin_rh() AND EXISTS (
        SELECT 1 FROM public.payslips p WHERE p.id = payslip_items.payslip_id AND p.company_id = public.current_user_company_id()))
    WITH CHECK (public.is_admin_rh() AND EXISTS (
        SELECT 1 FROM public.payslips p WHERE p.id = payslip_items.payslip_id AND p.company_id = public.current_user_company_id()));

CREATE POLICY "esocial_events_admin_policy" ON public.esocial_events FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

CREATE POLICY "benefits_catalog_select_policy" ON public.benefits_catalog FOR SELECT
    USING (company_id = public.current_user_company_id());
CREATE POLICY "benefits_catalog_write_policy" ON public.benefits_catalog FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "job_openings_select_policy" ON public.job_openings FOR SELECT
    USING (company_id = public.current_user_company_id());
CREATE POLICY "job_openings_write_policy" ON public.job_openings FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "candidate_applications_select_policy" ON public.candidate_applications FOR SELECT
    USING (company_id = public.current_user_company_id() AND (
        public.is_manager_or_admin()
        OR lower(candidate_email) = lower((SELECT email FROM public.profiles WHERE id = auth.uid()))
    ));
CREATE POLICY "candidate_applications_insert_policy" ON public.candidate_applications FOR INSERT
    WITH CHECK (company_id = public.current_user_company_id());
CREATE POLICY "candidate_applications_update_policy" ON public.candidate_applications FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "candidate_applications_delete_policy" ON public.candidate_applications FOR DELETE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

-- ------------------------------------------------------------------------------
-- 1.4  Ponto
-- ------------------------------------------------------------------------------
CREATE POLICY "time_logs_select_policy" ON public.time_logs FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));
-- Sem policy de escrita: batidas entram so por register_and_sign_time_punch (DEFINER)
-- e por apply_time_adjustment (abaixo). Trilha imutavel tambem para o cliente.
REVOKE INSERT, UPDATE, DELETE ON public.time_logs FROM authenticated, anon;

CREATE POLICY "time_adjustments_select_policy" ON public.time_adjustments FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "time_adjustments_insert_policy" ON public.time_adjustments FOR INSERT
    WITH CHECK (
        company_id = public.current_user_company_id()
        AND (
            (user_id = auth.uid() AND status = 'PENDING')
            OR (public.is_manager_or_admin() AND user_id <> auth.uid())
        )
    );
-- Aprovar/rejeitar: gestor/RH, nunca o proprio pedido
CREATE POLICY "time_adjustments_review_policy" ON public.time_adjustments FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin() AND user_id <> auth.uid())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin() AND user_id <> auth.uid());

-- Tratamento aprovado por gestor/RH gera uma batida corrigida (antes: INSERT direto em time_logs)
CREATE OR REPLACE FUNCTION public.apply_time_adjustment(
    p_user_id UUID,
    p_timestamp TIMESTAMPTZ,
    p_type time_log_type_enum,
    p_device_info TEXT
)
RETURNS UUID AS $$
DECLARE
    v_company UUID;
    v_id UUID;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_manager_or_admin() THEN
        RAISE EXCEPTION 'Apenas gestor ou RH pode tratar batidas.' USING ERRCODE = '42501';
    END IF;
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Voce nao pode tratar a propria batida.' USING ERRCODE = '42501';
    END IF;

    SELECT company_id INTO v_company FROM public.profiles WHERE id = p_user_id;
    IF v_company IS NULL OR v_company <> public.current_user_company_id() THEN
        RAISE EXCEPTION 'Colaborador nao pertence a sua empresa.' USING ERRCODE = '42501';
    END IF;

    -- previous_hash/signature_hash sao preenchidos pelo trigger fn_enforce_time_log_integrity
    INSERT INTO public.time_logs (company_id, user_id, timestamp, type, device_info)
    VALUES (v_company, p_user_id, p_timestamp, p_type, p_device_info)
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions; -- extensions: digest() (pgcrypto) usado pelo trigger de ponto
REVOKE ALL ON FUNCTION public.apply_time_adjustment(UUID, TIMESTAMPTZ, time_log_type_enum, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_time_adjustment(UUID, TIMESTAMPTZ, time_log_type_enum, TEXT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 1.11  Avaliacao, PDI e treinamentos
-- ------------------------------------------------------------------------------
CREATE POLICY "evaluations_select_policy" ON public.evaluations FOR SELECT
    USING (company_id = public.current_user_company_id()
           AND (evaluated_id = auth.uid() OR evaluator_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "evaluations_insert_policy" ON public.evaluations FOR INSERT
    WITH CHECK (company_id = public.current_user_company_id()
                AND (evaluator_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "evaluations_admin_policy" ON public.evaluations FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "evaluations_delete_policy" ON public.evaluations FOR DELETE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "pdi_goals_owner_or_manager_policy" ON public.pdi_goals FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

CREATE POLICY "trainings_select_policy" ON public.trainings FOR SELECT
    USING (company_id = public.current_user_company_id());
CREATE POLICY "trainings_write_policy" ON public.trainings FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "training_modules_select_policy" ON public.training_modules FOR SELECT
    USING (training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id()));
CREATE POLICY "training_modules_write_policy" ON public.training_modules FOR ALL
    USING (public.is_manager_or_admin()
           AND training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id()))
    WITH CHECK (public.is_manager_or_admin()
           AND training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id()));

CREATE POLICY "user_trainings_owner_or_manager_policy" ON public.user_trainings FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

-- ------------------------------------------------------------------------------
-- 1.6  Storage: dono do arquivo (pasta {empresa}/{usuario}/...) ou gestor/RH
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "hr_documents_tenant_select" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_tenant_insert" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_tenant_delete" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_owner_or_admin_select" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_owner_or_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_owner_or_admin_delete" ON storage.objects;

CREATE POLICY "hr_documents_owner_or_admin_select" ON storage.objects FOR SELECT
    USING (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
        AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
    );
CREATE POLICY "hr_documents_owner_or_admin_insert" ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
        AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
    );
CREATE POLICY "hr_documents_owner_or_admin_delete" ON storage.objects FOR DELETE
    USING (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
        AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
    );

-- ------------------------------------------------------------------------------
-- 2.1  Auditoria a prova de forja
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_audit_event(
    p_action_type TEXT,
    p_target_resource TEXT,
    p_details TEXT DEFAULT NULL,
    p_device_info TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501';
    END IF;
    IF p_action_type NOT IN ('INSERT', 'UPDATE', 'DELETE', 'EXPORT', 'LOGIN', 'VIEW') THEN
        RAISE EXCEPTION 'Tipo de acao invalido.' USING ERRCODE = '22023';
    END IF;

    SELECT email INTO v_email FROM public.profiles WHERE id = v_uid;

    -- ator e empresa vem do servidor, nunca do cliente
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details, device_info)
    VALUES (public.current_user_company_id(), v_uid, COALESCE(v_email, 'desconhecido'),
            p_action_type, left(p_target_resource, 255), p_details, left(p_device_info, 500));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.log_audit_event(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_audit_event(TEXT, TEXT, TEXT, TEXT) TO authenticated;

DROP POLICY IF EXISTS "audit_logs_insert_policy" ON public.audit_logs;
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.audit_logs_immutable()
RETURNS TRIGGER AS $$
BEGIN
    IF auth.uid() IS NOT NULL THEN
        RAISE EXCEPTION 'A trilha de auditoria e imutavel.' USING ERRCODE = '42501';
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable BEFORE UPDATE OR DELETE ON public.audit_logs
    FOR EACH ROW EXECUTE FUNCTION public.audit_logs_immutable();
