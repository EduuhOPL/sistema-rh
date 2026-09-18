-- ==============================================================================
-- MIGRATION: 20260918000003_audit_coverage.sql
-- Descrição: A tela de login promete "Todo acesso a dado pessoal registrado",
--            mas so 5 fluxos gravavam auditoria (login, assinatura de
--            documento, ferias, beneficios, folha) e a policy de audit_logs era
--            FOR ALL por empresa: QUALQUER colaborador podia ler, ALTERAR e
--            APAGAR a trilha de auditoria.
--            1) audit_logs: leitura so RH_ADMIN; insercao so como o proprio
--               ator; sem UPDATE/DELETE (trilha imutavel).
--            2) Trigger de auditoria no banco (cobre qualquer caminho de
--               escrita, nao depende da tela lembrar de logar) nas tabelas
--               com dado pessoal/sensivel. Grava so NOMES das colunas
--               alteradas, nunca valores (evita vazar dado na propria trilha).
-- ==============================================================================

DROP POLICY IF EXISTS "audit_logs_policy" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_logs_select_policy" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_logs_insert_policy" ON public.audit_logs;

CREATE POLICY "audit_logs_select_policy" ON public.audit_logs
    FOR SELECT USING (company_id = public.current_user_company_id() AND public.is_admin_rh());
CREATE POLICY "audit_logs_insert_policy" ON public.audit_logs
    FOR INSERT WITH CHECK (company_id = public.current_user_company_id() AND actor_id = auth.uid());

CREATE OR REPLACE FUNCTION public.log_audit_change()
RETURNS TRIGGER AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT;
    v_new JSONB;
    v_old JSONB;
    v_row JSONB;
    v_company UUID;
    v_changed TEXT;
    v_detail TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RETURN COALESCE(NEW, OLD);  -- service role / jobs / portal publico: sem ator humano
    END IF;

    v_old := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
    v_new := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
    v_row := COALESCE(v_new, v_old);
    v_company := CASE WHEN TG_TABLE_NAME = 'companies' THEN (v_row->>'id')::uuid ELSE (v_row->>'company_id')::uuid END;

    IF TG_OP = 'UPDATE' THEN
        SELECT string_agg(k, ', ' ORDER BY k) INTO v_changed
        FROM jsonb_object_keys(v_new) k
        WHERE v_new->k IS DISTINCT FROM v_old->k
          AND k NOT IN ('updated_at', 'pin_hash');
        IF v_changed IS NULL THEN
            RETURN NEW;  -- so ruido (updated_at / registro de PIN)
        END IF;
        v_detail := 'Colunas alteradas: ' || v_changed;
    END IF;

    SELECT email INTO v_email FROM public.profiles WHERE id = v_uid;

    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details)
    VALUES (v_company, v_uid, COALESCE(v_email, 'desconhecido'), TG_OP,
            TG_TABLE_NAME || ' ' || COALESCE(v_row->>'id', ''), v_detail);

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DO $$
DECLARE t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'companies', 'profiles', 'time_adjustments', 'evaluations', 'pdi_goals',
        'job_openings', 'candidate_applications', 'career_tracks', 'succession_plans',
        'employee_competencies', 'employee_feedbacks', 'esocial_events', 'diversity_demographics'
    ] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%1$s ON public.%1$s', t);
        EXECUTE format('CREATE TRIGGER trg_audit_%1$s AFTER INSERT OR UPDATE OR DELETE ON public.%1$s FOR EACH ROW EXECUTE FUNCTION public.log_audit_change()', t);
    END LOOP;
END $$;
