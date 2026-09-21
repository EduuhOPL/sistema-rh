-- ==============================================================================
-- MIGRATION: 20260919000006_lgpd_rights.sql
-- Origem: PLANO_CORRECAO_PRONTIDAO_SAAS.md, itens 2.2 e 2.3 (LGPD operacional).
--
-- 1) data_subject_requests: registro das solicitacoes dos titulares (Art. 18 LGPD)
--    com prazo (15 dias), status e resposta.
-- 2) export_personal_data: acesso/portabilidade. O proprio titular ou o RH_ADMIN
--    (com MFA) da mesma empresa. Fica registrado na auditoria (EXPORT).
-- 3) erase_employee_optional_data: elimina dados que NAO precisam ser guardados por
--    obrigacao legal, de ex-colaboradores (perfil inativo). Cadastro basico, ponto,
--    folha e ferias permanecem (guarda legal): confirmar prazos com o juridico.
--
-- NOTA: feedbacks de gestao (employee_feedbacks) NAO entram na exportacao do titular;
-- se o juridico entender que devem entrar, incluir a tabela na funcao.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.data_subject_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL DEFAULT public.current_user_company_id() REFERENCES public.companies(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE RESTRICT,
    request_type VARCHAR(30) NOT NULL CHECK (request_type IN
        ('ACESSO', 'CORRECAO', 'ELIMINACAO', 'PORTABILIDADE', 'INFORMACAO', 'REVOGACAO_CONSENTIMENTO', 'OUTRO')),
    details TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA', 'EM_ANALISE', 'ATENDIDA', 'RECUSADA')),
    due_date DATE NOT NULL DEFAULT (CURRENT_DATE + 15),
    resolution TEXT,
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dsr_company_status ON public.data_subject_requests(company_id, status, due_date);

ALTER TABLE public.data_subject_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "dsr_select_policy" ON public.data_subject_requests;
DROP POLICY IF EXISTS "dsr_insert_policy" ON public.data_subject_requests;
DROP POLICY IF EXISTS "dsr_update_policy" ON public.data_subject_requests;

CREATE POLICY "dsr_select_policy" ON public.data_subject_requests FOR SELECT
    USING (company_id = public.current_user_company_id() AND (subject_id = auth.uid() OR public.is_admin_rh()));
-- Titular abre a propria solicitacao; RH_ADMIN pode registrar em nome de qualquer titular da empresa
CREATE POLICY "dsr_insert_policy" ON public.data_subject_requests FOR INSERT
    WITH CHECK (
        company_id = public.current_user_company_id()
        AND requested_by = auth.uid()
        AND status = 'ABERTA'
        AND (subject_id = auth.uid() OR public.is_admin_rh())
    );
CREATE POLICY "dsr_update_policy" ON public.data_subject_requests FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

DROP TRIGGER IF EXISTS trg_audit_data_subject_requests ON public.data_subject_requests;
CREATE TRIGGER trg_audit_data_subject_requests AFTER INSERT OR UPDATE OR DELETE ON public.data_subject_requests
    FOR EACH ROW EXECUTE FUNCTION public.log_audit_change();

-- ------------------------------------------------------------------------------
-- Exportacao (acesso / portabilidade)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.export_personal_data(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_profile public.profiles%ROWTYPE;
    v_result JSONB;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
    IF v_profile.id IS NULL THEN
        RAISE EXCEPTION 'Titular nao encontrado.' USING ERRCODE = 'P0002';
    END IF;

    IF NOT (
        p_user_id = auth.uid()
        OR (public.is_admin_rh() AND v_profile.company_id = public.current_user_company_id())
    ) THEN
        RAISE EXCEPTION 'Voce so pode exportar os seus proprios dados.' USING ERRCODE = '42501';
    END IF;

    v_result := jsonb_build_object(
        'exportado_em', NOW(),
        'observacao', 'Dados pessoais tratados pela empresa. Anotacoes internas de gestao nao integram esta exportacao.',
        'cadastro', to_jsonb(v_profile),
        'documentos', COALESCE((SELECT jsonb_agg(to_jsonb(d)) FROM public.documents d WHERE d.user_id = p_user_id), '[]'::jsonb),
        'avaliacoes_recebidas', COALESCE((SELECT jsonb_agg(to_jsonb(e)) FROM public.evaluations e WHERE e.evaluated_id = p_user_id), '[]'::jsonb),
        'metas_pdi', COALESCE((SELECT jsonb_agg(to_jsonb(g)) FROM public.pdi_goals g WHERE g.user_id = p_user_id), '[]'::jsonb),
        'ferias', COALESCE((SELECT jsonb_agg(to_jsonb(v)) FROM public.vacation_requests v WHERE v.user_id = p_user_id), '[]'::jsonb),
        'beneficios', COALESCE((SELECT jsonb_agg(to_jsonb(b)) FROM public.employee_benefits b WHERE b.user_id = p_user_id), '[]'::jsonb),
        'treinamentos', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.user_trainings t WHERE t.user_id = p_user_id), '[]'::jsonb),
        'registros_de_ponto', COALESCE((SELECT jsonb_agg(to_jsonb(l) ORDER BY l.timestamp) FROM public.time_logs l WHERE l.user_id = p_user_id), '[]'::jsonb),
        'tratamentos_de_ponto', COALESCE((SELECT jsonb_agg(to_jsonb(a)) FROM public.time_adjustments a WHERE a.user_id = p_user_id), '[]'::jsonb),
        'holerites', COALESCE((
            SELECT jsonb_agg(to_jsonb(s) || jsonb_build_object('itens',
                COALESCE((SELECT jsonb_agg(to_jsonb(i)) FROM public.payslip_items i WHERE i.payslip_id = s.id), '[]'::jsonb)))
            FROM public.payslips s WHERE s.user_id = p_user_id), '[]'::jsonb),
        'dispositivos_confiaveis', COALESCE((
            SELECT jsonb_agg(jsonb_build_object('nome', x.device_name, 'navegador', x.user_agent,
                                                'cadastrado_em', x.registered_at, 'ultimo_uso', x.last_used_at))
            FROM public.user_trusted_devices x WHERE x.user_id = p_user_id), '[]'::jsonb),
        'candidaturas', COALESCE((
            SELECT jsonb_agg(to_jsonb(c)) FROM public.candidate_applications c
            WHERE lower(c.candidate_email) = lower(v_profile.email)), '[]'::jsonb)
    );

    PERFORM public.log_audit_event(
        'EXPORT',
        'Exportacao de dados pessoais de ' || v_profile.full_name,
        CASE WHEN p_user_id = auth.uid() THEN 'Titular exportou os proprios dados (LGPD Art. 18).'
             ELSE 'RH exportou os dados do titular (LGPD Art. 18).' END
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.export_personal_data(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.export_personal_data(UUID) TO authenticated;

-- ------------------------------------------------------------------------------
-- Eliminacao dos dados opcionais de ex-colaborador (perfil inativo)
-- Os ARQUIVOS no Storage sao removidos pela aplicacao ANTES desta chamada.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.erase_employee_optional_data(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_profile public.profiles%ROWTYPE;
    n_docs INT; n_eval INT; n_pdi INT; n_ben INT; n_train INT; n_dev INT; n_fb INT; n_pin INT;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin_rh() THEN
        RAISE EXCEPTION 'Apenas RH_ADMIN (com MFA) pode eliminar dados de titulares.' USING ERRCODE = '42501';
    END IF;
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Voce nao pode eliminar os proprios dados por aqui.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
    IF v_profile.id IS NULL OR v_profile.company_id <> public.current_user_company_id() THEN
        RAISE EXCEPTION 'Titular nao encontrado na sua empresa.' USING ERRCODE = 'P0002';
    END IF;
    IF v_profile.is_active THEN
        RAISE EXCEPTION 'A eliminacao so vale para colaborador desligado (perfil inativo).' USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.documents WHERE user_id = p_user_id;              GET DIAGNOSTICS n_docs = ROW_COUNT;
    DELETE FROM public.evaluations WHERE evaluated_id = p_user_id;       GET DIAGNOSTICS n_eval = ROW_COUNT;
    DELETE FROM public.pdi_goals WHERE user_id = p_user_id;              GET DIAGNOSTICS n_pdi = ROW_COUNT;
    DELETE FROM public.employee_benefits WHERE user_id = p_user_id;      GET DIAGNOSTICS n_ben = ROW_COUNT;
    DELETE FROM public.user_trainings WHERE user_id = p_user_id;         GET DIAGNOSTICS n_train = ROW_COUNT;
    DELETE FROM public.user_trusted_devices WHERE user_id = p_user_id;   GET DIAGNOSTICS n_dev = ROW_COUNT;
    DELETE FROM public.employee_feedbacks WHERE employee_id = p_user_id; GET DIAGNOSTICS n_fb = ROW_COUNT;
    DELETE FROM public.user_pins WHERE user_id = p_user_id;              GET DIAGNOSTICS n_pin = ROW_COUNT;

    UPDATE public.profiles SET mother_name = NULL, rg_number = NULL WHERE id = p_user_id;

    PERFORM public.log_audit_event(
        'DELETE',
        'Eliminacao de dados opcionais de ' || v_profile.full_name,
        'Documentos: ' || n_docs || ', avaliacoes: ' || n_eval || ', PDI: ' || n_pdi || ', beneficios: ' || n_ben
            || ', treinamentos: ' || n_train || ', dispositivos: ' || n_dev || ', feedbacks: ' || n_fb
            || '. Cadastro basico, ponto, folha e ferias mantidos por obrigacao legal.'
    );

    RETURN jsonb_build_object('documentos', n_docs, 'avaliacoes', n_eval, 'pdi', n_pdi, 'beneficios', n_ben,
                              'treinamentos', n_train, 'dispositivos', n_dev, 'feedbacks', n_fb, 'pin', n_pin);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.erase_employee_optional_data(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erase_employee_optional_data(UUID) TO authenticated;
