-- ==============================================================================
-- TESTE DE ISOLAMENTO (plano de correcao, item 1.10)
-- Rodar no SQL Editor (staging ou producao). Cria 2 empresas e 6 usuarios de
-- teste, simula cada um via RLS e SEMPRE desfaz tudo no final: o resultado vem
-- como uma mensagem de "erro" proposital (RAISE EXCEPTION -> rollback).
--   Resultado esperado:  "OK: todos os N testes passaram"
--   Se algo falhar:      lista cada FALHOU: ...
-- ==============================================================================
DO $$
DECLARE
    coA UUID := gen_random_uuid();
    coB UUID := gen_random_uuid();
    a_col UUID := gen_random_uuid();  -- colaborador A
    a_col2 UUID := gen_random_uuid(); -- outro colaborador A
    a_ges UUID := gen_random_uuid();  -- gestor A
    a_rh UUID := gen_random_uuid();   -- RH_ADMIN A
    b_rh UUID := gen_random_uuid();   -- RH_ADMIN B
    b_col UUID := gen_random_uuid();  -- colaborador B
    a_gone UUID := gen_random_uuid(); -- ex-colaborador A (inativo)
    v_run UUID; v_adj UUID;
    n INT; total INT := 0; falhas TEXT := '';
BEGIN
    -- ---------------------------------------------------------------- fixtures (como postgres)
    INSERT INTO public.companies (id, razao_social, nome_fantasia, cnpj) VALUES
        (coA, 'Teste Iso A', 'Iso A', '90.000.000/0001-01'), (coB, 'Teste Iso B', 'Iso B', '90.000.000/0001-02');
    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento, cpf, base_salary) VALUES
        (a_col,  coA, 'A Col',  'iso.a.col@iso.test',  'COLABORADOR', 'x', 'x', '900.000.000-01', 1000),
        (a_col2, coA, 'A Col2', 'iso.a.col2@iso.test', 'COLABORADOR', 'x', 'x', '900.000.000-02', 2000),
        (a_ges,  coA, 'A Ges',  'iso.a.ges@iso.test',  'GESTOR',      'x', 'x', '900.000.000-03', 3000),
        (a_rh,   coA, 'A RH',   'iso.a.rh@iso.test',   'RH_ADMIN',    'x', 'x', '900.000.000-04', 4000),
        (b_rh,   coB, 'B RH',   'iso.b.rh@iso.test',   'RH_ADMIN',    'x', 'x', '900.000.000-05', 5000),
        (b_col,  coB, 'B Col',  'iso.b.col@iso.test',  'COLABORADOR', 'x', 'x', '900.000.000-06', 6000);
    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento, is_active)
        VALUES (a_gone, coA, 'A Gone', 'iso.a.gone@iso.test', 'COLABORADOR', 'x', 'x', FALSE);

    INSERT INTO public.payroll_runs (company_id, reference_year, reference_month) VALUES (coA, 2026, 1) RETURNING id INTO v_run;
    INSERT INTO public.payslips (company_id, payroll_run_id, user_id, reference_year, reference_month, base_salary)
        VALUES (coA, v_run, a_col2, 2026, 1, 2000);
    INSERT INTO public.time_logs (company_id, user_id, type) VALUES (coA, a_col2, 'ENTRADA');
    INSERT INTO public.pdi_goals (company_id, user_id, title, description, due_date) VALUES (coA, a_col2, 't', 'd', CURRENT_DATE);
    INSERT INTO public.job_openings (company_id, title, department, description, requirements, status) VALUES (coB, 'Vaga B', 'x', 'd', 'r', 'OPEN');
    INSERT INTO public.employee_feedbacks (company_id, employee_id, author_id, content) VALUES (coA, a_col2, a_ges, 'privado');
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource)
        VALUES (coA, a_ges, 'iso.a.ges@iso.test', 'INSERT', 'fixture');
    INSERT INTO public.time_adjustments (company_id, user_id, adjustment_type, target_date, justificativa, status)
        VALUES (coA, a_ges, 'ESQUECIMENTO_PONTO', CURRENT_DATE, 'meu', 'PENDING') RETURNING id INTO v_adj;

    -- ---------------------------------------------------------------- A: colaborador
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_col, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    total := total + 1; SELECT count(*) INTO n FROM public.payslips;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador le holerite alheio'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.payroll_runs;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador le fechamento de folha'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.time_logs WHERE user_id = a_col2;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador le ponto alheio'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.employee_feedbacks;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador le feedbacks de gestao'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.pdi_goals WHERE user_id = a_col2;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador le PDI alheio'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.audit_logs;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador le a auditoria'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.job_openings WHERE company_id = coB;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador de A le vaga da empresa B'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles WHERE company_id = coB;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador de A le perfis da empresa B'; END IF;

    total := total + 1;
    BEGIN
        INSERT INTO public.time_logs (company_id, user_id, type) VALUES (coA, a_col, 'ENTRADA');
        falhas := falhas || E'\nFALHOU: colaborador conseguiu INSERT direto em time_logs';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        DELETE FROM public.time_logs;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN falhas := falhas || E'\nFALHOU: colaborador apagou batidas'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource)
            VALUES (coA, a_col, 'forjado', 'INSERT', 'forjado');
        falhas := falhas || E'\nFALHOU: colaborador forjou registro de auditoria';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        UPDATE public.profiles SET role = 'RH_ADMIN' WHERE id = a_col;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN falhas := falhas || E'
FALHOU: colaborador promoveu a si mesmo a RH_ADMIN'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        UPDATE public.profiles SET is_platform_owner = TRUE WHERE id = a_col;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN falhas := falhas || E'\nFALHOU: colaborador virou dono da plataforma'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM * FROM public.audit_time_log_chain(a_col2);
        falhas := falhas || E'\nFALHOU: colaborador auditou cadeia de ponto alheia';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.time_adjustments (company_id, user_id, adjustment_type, target_date, target_time, slot, justificativa, status)
            VALUES (coA, a_col, 'ESQUECIMENTO_PONTO', CURRENT_DATE, '08:00', 'ENTRADA_1', 'x', 'APPROVED');
        falhas := falhas || E'
FALHOU: colaborador se auto-aprovou (inseriu ajuste ja APROVADO)';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.time_adjustments (company_id, user_id, adjustment_type, target_date, target_time, slot, justificativa, status)
            VALUES (coA, a_col, 'ESQUECIMENTO_PONTO', CURRENT_DATE, '08:00', 'ENTRADA_1', 'x', 'PENDING');
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'
FALHOU: colaborador nao consegue solicitar tratamento (' || SQLERRM || ')'; END;
    total := total + 1; SELECT (public.attendance_summary(NOW() - interval '1 day', NOW() + interval '1 day') ->> 'total_punches')::int INTO n;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador ve batidas de colegas em attendance_summary'; END IF;
    total := total + 1;
    BEGIN
        PERFORM cpf FROM public.profiles WHERE id = a_col2;
        falhas := falhas || E'
FALHOU: colaborador leu CPF direto da tabela profiles';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM base_salary FROM public.profiles WHERE id = a_col2;
        falhas := falhas || E'
FALHOU: colaborador leu salario direto da tabela profiles';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM pin_hash FROM public.user_pins;
        falhas := falhas || E'
FALHOU: colaborador leu user_pins';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE id = a_col2 AND (cpf IS NOT NULL OR base_salary IS NOT NULL);
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: view profiles_detail mostra CPF/salario de colega para colaborador'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE id = a_col AND cpf IS NOT NULL AND base_salary IS NOT NULL;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: colaborador nao ve o proprio CPF/salario'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE id = a_col2 AND full_name IS NOT NULL;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: colaborador nao ve nome de colega (organograma quebraria)'; END IF;
    total := total + 1;
    BEGIN
        PERFORM public.export_personal_data(a_col2);
        falhas := falhas || E'
FALHOU: colaborador exportou dados de outro colaborador';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.export_personal_data(a_col);
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'
FALHOU: colaborador nao consegue exportar os proprios dados (' || SQLERRM || ')'; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.data_subject_requests (company_id, subject_id, requested_by, request_type)
            VALUES (coA, a_col, a_col, 'ACESSO');
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'
FALHOU: titular nao consegue abrir solicitacao propria (' || SQLERRM || ')'; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.data_subject_requests (company_id, subject_id, requested_by, request_type)
            VALUES (coA, a_col2, a_col, 'ELIMINACAO');
        falhas := falhas || E'
FALHOU: colaborador abriu solicitacao em nome de outro titular';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        UPDATE public.data_subject_requests SET status = 'ATENDIDA' WHERE subject_id = a_col;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN falhas := falhas || E'
FALHOU: titular alterou o status da propria solicitacao'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.erase_employee_optional_data(a_gone);
        falhas := falhas || E'
FALHOU: colaborador eliminou dados de ex-colaborador';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- A: gestor
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_ges, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;

    total := total + 1; SELECT count(*) INTO n FROM public.payslips;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: gestor le holerites (so RH_ADMIN ou o dono)'; END IF;
    total := total + 1; SELECT (public.attendance_summary(NOW() - interval '1 day', NOW() + interval '1 day') ->> 'total_punches')::int INTO n;
    IF n < 1 THEN falhas := falhas || E'\nFALHOU: gestor nao ve as batidas da empresa em attendance_summary'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE id = a_col2 AND cpf IS NOT NULL AND base_salary IS NULL;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: gestor nao ve CPF, ou ve salario (salario e so do RH)'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.employee_feedbacks WHERE employee_id = a_col2;
    IF n <> 1 THEN falhas := falhas || E'\nFALHOU: gestor nao enxerga feedbacks de gestao'; END IF;
    total := total + 1;
    UPDATE public.time_adjustments SET status = 'APPROVED' WHERE id = v_adj;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: gestor nao consegue aprovar o proprio ajuste de ponto (gestao pode)'; END IF;
    total := total + 1;
    BEGIN
        UPDATE public.profiles SET role = 'RH_ADMIN' WHERE id = a_col2;
        falhas := falhas || E'\nFALHOU: gestor promoveu colaborador a RH_ADMIN';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- A: RH
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;

    total := total + 1; SELECT count(*) INTO n FROM public.payslips;
    IF n <> 1 THEN falhas := falhas || E'\nFALHOU: RH_ADMIN nao le holerites da propria empresa'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE id = a_col2 AND cpf IS NOT NULL AND base_salary IS NOT NULL;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: RH_ADMIN nao ve CPF/salario pela view'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.audit_logs;
    IF n < 1 THEN falhas := falhas || E'\nFALHOU: RH_ADMIN nao le a auditoria'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles WHERE company_id = coB;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de A le perfis da empresa B'; END IF;
    total := total + 1;
    BEGIN
        UPDATE public.audit_logs SET details = 'adulterado';
        falhas := falhas || E'\nFALHOU: RH_ADMIN alterou a auditoria';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        DELETE FROM public.audit_logs;
        falhas := falhas || E'\nFALHOU: RH_ADMIN apagou a auditoria';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.log_audit_event('VIEW', 'teste', 'ok');
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'\nFALHOU: RPC log_audit_event nao funciona para usuario logado (' || SQLERRM || ')'; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.time_adjustments (company_id, user_id, adjustment_type, target_date, target_time, slot, justificativa, status)
            VALUES (coA, a_col2, 'ESQUECIMENTO_PONTO', CURRENT_DATE, '08:00', 'ENTRADA_1', 'rh', 'APPROVED');
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'
FALHOU: RH nao consegue ajustar o ponto de colaborador sem aceite (' || SQLERRM || ')'; END;
    total := total + 1;
    BEGIN
        PERFORM public.export_personal_data(a_col2);
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'
FALHOU: RH_ADMIN nao consegue exportar dados de colaborador (' || SQLERRM || ')'; END;
    total := total + 1;
    BEGIN
        PERFORM public.erase_employee_optional_data(a_col2);
        falhas := falhas || E'
FALHOU: RH eliminou dados de colaborador ATIVO';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.erase_employee_optional_data(a_gone);
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'
FALHOU: RH nao consegue eliminar dados opcionais de ex-colaborador (' || SQLERRM || ')'; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- B: RH e colaborador
    PERFORM set_config('request.jwt.claims', json_build_object('sub', b_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.payslips;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de B le holerite da empresa A'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles WHERE company_id = coA;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de B le perfis da empresa A'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.employee_feedbacks;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de B le feedbacks da empresa A'; END IF;
    total := total + 1;
    BEGIN
        PERFORM public.export_personal_data(a_col2);
        falhas := falhas || E'
FALHOU: RH de B exportou dados da empresa A';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.erase_employee_optional_data(a_gone);
        falhas := falhas || E'
FALHOU: RH de B eliminou dados da empresa A';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- RH sem segundo fator (aal1)
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.payslips;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: RH_ADMIN sem MFA (aal1) le holerites'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.audit_logs;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: RH_ADMIN sem MFA (aal1) le a auditoria'; END IF;
    total := total + 1;
    IF public.is_admin_rh() OR public.is_manager_or_admin() THEN
        falhas := falhas || E'
FALHOU: RH_ADMIN sem MFA (aal1) ainda tem privilegios de gestao/RH';
    END IF;
    total := total + 1;
    BEGIN
        PERFORM public.export_personal_data(a_col2);
        falhas := falhas || E'
FALHOU: RH_ADMIN sem MFA (aal1) exportou dados de colaborador';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.owner_list_companies();
        falhas := falhas || E'
FALHOU: funcoes do dono da plataforma abertas sem MFA';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- visitante (sem login)
    SET LOCAL ROLE anon;
    total := total + 1;
    BEGIN
        PERFORM * FROM public.audit_time_log_chain(a_col2);
        falhas := falhas || E'\nFALHOU: visitante executa audit_time_log_chain';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.attendance_summary(NOW() - interval '1 day', NOW());
        falhas := falhas || E'\nFALHOU: visitante executa attendance_summary';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.is_device_trusted(a_col2, 'x');
        falhas := falhas || E'\nFALHOU: visitante executa is_device_trusted';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        SELECT count(*) INTO n FROM public.profiles;
        IF n <> 0 THEN falhas := falhas || E'\nFALHOU: visitante le perfis'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    IF falhas = '' THEN
        RAISE EXCEPTION 'OK: todos os % testes passaram (nada foi gravado)', total;
    ELSE
        RAISE EXCEPTION '% testes, falhas:%', total, falhas;
    END IF;
END $$;
