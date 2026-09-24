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
    own UUID := gen_random_uuid();    -- dono da plataforma
    coC UUID := gen_random_uuid(); c_col UUID := gen_random_uuid(); res JSONB; tk UUID;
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
    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento, is_platform_owner)
        VALUES (own, coA, 'Dono', 'iso.owner@iso.test', 'RH_ADMIN', 'x', 'x', TRUE);
    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento, is_active)
        VALUES (a_gone, coA, 'A Gone', 'iso.a.gone@iso.test', 'COLABORADOR', 'x', 'x', FALSE);

    INSERT INTO public.contact_requests (name, email, company, employees_range, consent_at)
        VALUES ('Lead Teste', 'lead@iso.test', 'Lead SA', 'Até 15', NOW());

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

    -- ---------------------------------------------------------------- cobranca: precos e bloqueio
    -- precos: le os valores ATUAIS de billing_settings (minimo 2.500,00; faixa 1-10 a 50,00/colaborador,
    -- 11+ a 30,00/colaborador). Se o dono mudar os precos em Assinaturas & Planos, estes numeros
    -- ficam desatualizados de novo — nao e falha de seguranca, e so recalcular e atualizar aqui.
    total := total + 1; SELECT public.compute_monthly_price_cents(10) INTO n;
    IF n <> 300000 THEN falhas := falhas || E'\nFALHOU: preco de 10 colaboradores = ' || n || ' (esperado 300000)'; END IF;
    total := total + 1; SELECT public.compute_monthly_price_cents(15) INTO n;
    IF n <> 315000 THEN falhas := falhas || E'\nFALHOU: preco de 15 colaboradores = ' || n || ' (esperado 315000)'; END IF;
    total := total + 1; SELECT public.compute_monthly_price_cents(16) INTO n;
    IF n <> 318000 THEN falhas := falhas || E'\nFALHOU: preco de 16 colaboradores = ' || n || ' (esperado 318000)'; END IF;
    total := total + 1; SELECT public.compute_monthly_price_cents(50) INTO n;
    IF n <> 420000 THEN falhas := falhas || E'\nFALHOU: preco de 50 colaboradores = ' || n || ' (esperado 420000)'; END IF;
    total := total + 1; SELECT public.compute_monthly_price_cents(200) INTO n;
    IF n <> 870000 THEN falhas := falhas || E'\nFALHOU: preco de 200 colaboradores = ' || n || ' (esperado 870000)'; END IF;
    total := total + 1; SELECT public.compute_monthly_price_cents(500) INTO n;
    IF n <> 1770000 THEN falhas := falhas || E'\nFALHOU: preco de 500 colaboradores = ' || n || ' (esperado 1770000)'; END IF;

    -- empresa nova nasce em teste gratis e nao e bloqueada
    total := total + 1;
    IF NOT EXISTS (SELECT 1 FROM public.subscriptions WHERE company_id = coA AND status = 'TRIAL') THEN
        falhas := falhas || E'\nFALHOU: empresa nova nao ganhou assinatura em teste gratis';
    END IF;
    total := total + 1;
    IF public.company_blocked_internal(coA) THEN falhas := falhas || E'\nFALHOU: empresa em teste gratis vigente foi bloqueada'; END IF;

    -- teste gratis vencido bloqueia
    UPDATE public.subscriptions SET trial_ends_at = NOW() - interval '1 day' WHERE company_id = coA;
    total := total + 1;
    IF NOT public.company_blocked_internal(coA) THEN falhas := falhas || E'\nFALHOU: teste gratis vencido nao bloqueou'; END IF;

    -- inadimplente: dentro da carencia acessa, depois bloqueia
    UPDATE public.subscriptions SET status = 'PAST_DUE', grace_until = NOW() + interval '3 days' WHERE company_id = coA;
    total := total + 1;
    IF public.company_blocked_internal(coA) THEN falhas := falhas || E'\nFALHOU: inadimplente dentro da carencia foi bloqueado'; END IF;
    UPDATE public.subscriptions SET grace_until = NOW() - interval '1 day' WHERE company_id = coA;
    total := total + 1;
    IF NOT public.company_blocked_internal(coA) THEN falhas := falhas || E'\nFALHOU: inadimplente apos a carencia nao foi bloqueado'; END IF;

    -- ISENTA nunca bloqueia
    UPDATE public.subscriptions SET is_exempt = TRUE WHERE company_id = coA;
    total := total + 1;
    IF public.company_blocked_internal(coA) THEN falhas := falhas || E'\nFALHOU: empresa isenta foi bloqueada'; END IF;
    UPDATE public.subscriptions SET is_exempt = FALSE, status = 'SUSPENDED' WHERE company_id = coA;

    -- BLOQUEADA: dados da empresa somem para todos (RH inclusive), mas o proprio perfil e o estado continuam legiveis
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.payslips;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de empresa bloqueada ainda le holerites'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles WHERE company_id = coA AND id <> a_rh;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de empresa bloqueada ainda le colaboradores'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles WHERE id = a_rh;
    IF n <> 1 THEN falhas := falhas || E'\nFALHOU: usuario bloqueado nao le o proprio perfil (nao conseguiria nem ver o aviso)'; END IF;
    total := total + 1;
    IF (public.my_subscription_status() ->> 'blocked') <> 'true' THEN
        falhas := falhas || E'\nFALHOU: my_subscription_status nao informa o bloqueio';
    END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.subscriptions WHERE company_id = coA;
    IF n <> 1 THEN falhas := falhas || E'\nFALHOU: empresa bloqueada nao le a propria assinatura'; END IF;
    RESET ROLE;

    -- colaborador nao mexe em assinatura nem enxerga a de outra empresa
    PERFORM set_config('request.jwt.claims', json_build_object('sub', b_col, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.subscriptions WHERE company_id = coA;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: colaborador de B le a assinatura da empresa A'; END IF;
    total := total + 1;
    BEGIN
        UPDATE public.subscriptions SET status = 'ACTIVE' WHERE company_id = coB;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN falhas := falhas || E'\nFALHOU: colaborador reativou a propria assinatura'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        UPDATE public.billing_settings SET min_price_cents = 1;
        GET DIAGNOSTICS n = ROW_COUNT;
        IF n > 0 THEN falhas := falhas || E'\nFALHOU: colaborador alterou precos da plataforma'; END IF;
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- perfil INATIVO nao acessa nada
    -- (empresa isenta so para o bloqueio por assinatura nao mascarar este teste)
    UPDATE public.subscriptions SET is_exempt = TRUE WHERE company_id = coA;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_col2, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    IF public.current_user_company_id() IS DISTINCT FROM coA THEN falhas := falhas || E'
FALHOU: colaborador ativo perdeu o acesso (correcao bloqueou demais)'; END IF;
    RESET ROLE;

    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_gone, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    IF public.current_user_company_id() IS NOT NULL THEN falhas := falhas || E'
FALHOU: ex-colaborador (inativo) ainda tem empresa'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.time_logs;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: ex-colaborador (inativo) ainda le dados da empresa'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles WHERE id = a_gone;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: inativo nao le o proprio perfil (a tela nao conseguiria avisar)'; END IF;
    RESET ROLE;

    -- ---------------------------------------------------------------- encerramento de empresa (erase_company_data)
    PERFORM set_config('request.jwt.claims', '{}', true);
    INSERT INTO public.companies (id, razao_social, nome_fantasia, cnpj) VALUES (coC, 'Teste Iso C', 'Iso C', '90.000.000/0001-03');
    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento)
        VALUES (c_col, coC, 'C Col', 'iso.c.col@iso.test', 'COLABORADOR', 'x', 'x');
    INSERT INTO public.time_logs (company_id, user_id, type) VALUES (coC, c_col, 'ENTRADA');
    total := total + 1;
    BEGIN PERFORM public.erase_company_data(coC); falhas := falhas || E'
FALHOU: apagou empresa sem assinatura cancelada'; EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN PERFORM public.erase_company_data(coA); falhas := falhas || E'
FALHOU: apagou a empresa do dono da plataforma'; EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    SET LOCAL ROLE authenticated;
    BEGIN PERFORM public.erase_company_data(coC); falhas := falhas || E'
FALHOU: usuario comum executou erase_company_data'; EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;
    UPDATE public.subscriptions SET status = 'CANCELED' WHERE company_id = coC;
    res := public.erase_company_data(coC, 'iso@test');
    total := total + 1;
    IF EXISTS (SELECT 1 FROM public.companies WHERE id = coC) OR EXISTS (SELECT 1 FROM public.profiles WHERE company_id = coC)
       OR EXISTS (SELECT 1 FROM public.time_logs WHERE company_id = coC) THEN falhas := falhas || E'
FALHOU: encerrar empresa deixou dados para tras'; END IF;
    total := total + 1;
    IF (SELECT count(*) FROM public.company_erasures WHERE company_id = coC) <> 1 OR NOT (res -> 'user_ids') @> to_jsonb(c_col::text) THEN
        falhas := falhas || E'
FALHOU: lapide/lista de usuarios do encerramento incorreta';
    END IF;

    -- ---------------------------------------------------------------- suporte e avisos
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    tk := public.create_support_ticket('DUVIDA', 'Assunto de teste', 'Mensagem de teste');
    total := total + 1;
    BEGIN INSERT INTO public.support_tickets (company_id, category, subject, message, first_response_due_at) VALUES (coA, 'DUVIDA', 'x', 'yyy', NOW());
          falhas := falhas || E'
FALHOU: usuario inseriu chamado direto na tabela'; EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN PERFORM public.owner_respond_ticket(tk, 'eu mesmo', 'RESOLVED'); falhas := falhas || E'
FALHOU: RH respondeu como dono da plataforma'; EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1; SELECT count(*) INTO n FROM public.support_tickets;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: RH nao ve o proprio chamado (' || n || ')'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_col, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    BEGIN PERFORM public.create_support_ticket('DUVIDA', 'Colab abre', 'nao pode'); falhas := falhas || E'
FALHOU: colaborador abriu chamado'; EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1; SELECT count(*) INTO n FROM public.support_tickets;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: colaborador le chamado da empresa'; END IF;
    total := total + 1;
    BEGIN INSERT INTO public.platform_announcements (kind, title, body) VALUES ('INFO', 'fake', 'fake'); GET DIAGNOSTICS n = ROW_COUNT;
          IF n > 0 THEN falhas := falhas || E'
FALHOU: colaborador criou aviso da plataforma'; END IF; EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', b_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.support_tickets;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: RH de outra empresa ve chamado de A'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.support_tickets;
    IF n < 1 THEN falhas := falhas || E'
FALHOU: dono da plataforma nao ve chamados'; END IF;
    PERFORM public.owner_respond_ticket(tk, 'Resposta de teste', 'RESOLVED');
    total := total + 1;
    IF NOT EXISTS (SELECT 1 FROM public.support_tickets WHERE id = tk AND status = 'RESOLVED' AND owner_response IS NOT NULL AND resolved_at IS NOT NULL) THEN
        falhas := falhas || E'
FALHOU: resposta do dono nao foi gravada'; END IF;
    INSERT INTO public.platform_announcements (kind, title, body, starts_at, ends_at)
        VALUES ('MAINTENANCE', 'Iso ativo', 'teste', NOW(), NOW() + interval '1 hour'), ('MAINTENANCE', 'Iso encerrado', 'teste', NOW() - interval '2 hours', NOW() - interval '1 hour');
    RESET ROLE;
    SET LOCAL ROLE anon;
    total := total + 1; SELECT count(*) INTO n FROM public.active_announcements() WHERE title LIKE 'Iso %';
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: avisos ativos publicos incorretos (esperado 1, veio ' || n || ')'; END IF;
    total := total + 1;
    BEGIN PERFORM 1 FROM public.platform_announcements LIMIT 1; falhas := falhas || E'
FALHOU: anonimo le a tabela de avisos direto'; EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- aceite dos Termos e consentimentos (append-only, cada um le o proprio; RH da empresa le os da empresa)
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_col, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    PERFORM public.accept_terms('iso-v1');
    PERFORM public.accept_terms('iso-v1'); -- idempotente
    total := total + 1;
    IF NOT public.my_terms_accepted('iso-v1') OR public.my_terms_accepted('iso-v2') THEN falhas := falhas || E'
FALHOU: aceite de termos nao registrou/verificou a versao'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.terms_acceptances;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: aceite duplicado ou invisivel ao proprio usuario (' || n || ')'; END IF;
    total := total + 1;
    BEGIN INSERT INTO public.terms_acceptances (user_id, company_id, version) VALUES (a_col, coA, 'forjado');
          falhas := falhas || E'
FALHOU: usuario inseriu aceite direto na tabela'; EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN DELETE FROM public.terms_acceptances; GET DIAGNOSTICS n = ROW_COUNT;
          IF n > 0 THEN falhas := falhas || E'
FALHOU: usuario apagou aceite de termos'; END IF; EXCEPTION WHEN OTHERS THEN NULL; END;
    PERFORM public.record_consent('GEOLOCATION', TRUE, 'iso-v1');
    PERFORM public.record_consent('GEOLOCATION', FALSE, 'iso-v1');
    total := total + 1;
    IF (SELECT granted FROM public.my_consents() WHERE purpose = 'GEOLOCATION') IS DISTINCT FROM FALSE THEN falhas := falhas || E'
FALHOU: consentimento nao vale o ultimo registro'; END IF;
    total := total + 1;
    BEGIN PERFORM public.record_consent('OUTRA', TRUE, 'x'); falhas := falhas || E'
FALHOU: finalidade de consentimento invalida aceita'; EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_col2, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.terms_acceptances;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: colaborador le o aceite de outro colaborador'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.user_consents;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: colaborador le o consentimento de outro colaborador'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.terms_acceptances;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: RH nao ve o aceite dos termos da propria empresa (' || n || ')'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', b_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.terms_acceptances;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: RH de outra empresa ve aceite de termos de A'; END IF;
    total := total + 1; SELECT count(*) INTO n FROM public.user_consents;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: RH de outra empresa ve consentimentos de A'; END IF;
    RESET ROLE;

    -- fila de desligados: RH le quem foi desligado (deactivated_at), outra empresa nao
    UPDATE public.profiles SET deactivated_at = NOW(), deactivated_by = a_rh WHERE id = a_gone;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE is_active = FALSE AND deactivated_at IS NOT NULL;
    IF n <> 1 THEN falhas := falhas || E'
FALHOU: RH nao ve o desligado na fila de desligados (viu ' || n || ')'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', b_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.profiles_detail WHERE deactivated_at IS NOT NULL;
    IF n <> 0 THEN falhas := falhas || E'
FALHOU: RH de outra empresa ve desligados de A'; END IF;
    RESET ROLE;
    UPDATE public.profiles SET deactivated_at = NULL, deactivated_by = NULL WHERE id = a_gone;

    UPDATE public.profiles SET is_active = FALSE WHERE id IN (a_ges, a_rh);
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_ges, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    IF public.is_manager_or_admin() THEN falhas := falhas || E'
FALHOU: gestor inativo ainda e gestor'; END IF;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    IF public.is_admin_rh() OR public.is_manager_or_admin() THEN falhas := falhas || E'
FALHOU: RH inativo ainda e RH'; END IF;
    RESET ROLE;
    UPDATE public.profiles SET is_active = TRUE WHERE id IN (a_ges, a_rh);
    UPDATE public.subscriptions SET is_exempt = FALSE WHERE company_id = coA;

    -- ---------------------------------------------------------------- dono da plataforma: aba Empresas
    total := total + 1;
    IF NOT public.is_valid_cnpj('11.222.333/0001-81') THEN falhas := falhas || E'\nFALHOU: CNPJ valido recusado'; END IF;
    total := total + 1;
    IF public.is_valid_cnpj('11.222.333/0001-82') OR public.is_valid_cnpj('11.111.111/1111-11') OR public.is_valid_cnpj('123') THEN
        falhas := falhas || E'\nFALHOU: CNPJ invalido aceito';
    END IF;

    PERFORM set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.owner_companies_detail() WHERE id IN (coA, coB);
    IF n <> 2 THEN falhas := falhas || E'\nFALHOU: dono nao lista as empresas (' || n || ')'; END IF;
    total := total + 1;
    BEGIN
        PERFORM public.owner_update_company(coB, 'Iso B Editada', 'Iso B Fantasia', '11.222.333/0001-81', 'IE-1');
    EXCEPTION WHEN OTHERS THEN falhas := falhas || E'\nFALHOU: dono nao consegue editar empresa (' || SQLERRM || ')'; END;
    total := total + 1;
    BEGIN
        PERFORM public.owner_update_company(coB, 'X', 'Y', '11.222.333/0001-82', NULL);
        falhas := falhas || E'\nFALHOU: dono gravou CNPJ invalido';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;
    total := total + 1; SELECT count(*) INTO n FROM public.companies WHERE id = coB AND nome_fantasia = 'Iso B Fantasia' AND cnpj = '11.222.333/0001-81';
    IF n <> 1 THEN falhas := falhas || E'\nFALHOU: edicao da empresa nao foi gravada formatada'; END IF;

    -- dono SEM MFA (aal1) e RH comum nao usam as funcoes de empresas
    PERFORM set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    BEGIN
        PERFORM * FROM public.owner_companies_detail();
        falhas := falhas || E'\nFALHOU: dono sem MFA lista empresas';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1;
    BEGIN
        PERFORM * FROM public.owner_companies_detail();
        falhas := falhas || E'\nFALHOU: RH comum lista todas as empresas da plataforma';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        PERFORM public.owner_update_company(coB, 'Hack', 'Hack', '11.222.333/0001-81', NULL);
        falhas := falhas || E'\nFALHOU: RH comum editou outra empresa';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    -- ---------------------------------------------------------------- landing: contatos comerciais
    PERFORM set_config('request.jwt.claims', json_build_object('sub', a_rh, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.contact_requests;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: RH de empresa cliente le os contatos da landing'; END IF;
    total := total + 1;
    BEGIN
        INSERT INTO public.contact_requests (name, email, company, employees_range, consent_at) VALUES ('x', 'x@x.x', 'x', 'Até 15', NOW());
        falhas := falhas || E'\nFALHOU: usuario logado gravou direto em contact_requests';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    RESET ROLE;

    PERFORM set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated', 'aal', 'aal2')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.contact_requests;
    IF n < 1 THEN falhas := falhas || E'\nFALHOU: dono com MFA nao ve os contatos da landing'; END IF;
    RESET ROLE;

    PERFORM set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    SET LOCAL ROLE authenticated;
    total := total + 1; SELECT count(*) INTO n FROM public.contact_requests;
    IF n <> 0 THEN falhas := falhas || E'\nFALHOU: dono sem MFA ve os contatos da landing'; END IF;
    RESET ROLE;

    -- ---------------------------------------------------------------- visitante (sem login)
    SET LOCAL ROLE anon;
    total := total + 1;
    BEGIN
        PERFORM count(*) FROM public.contact_requests;
        falhas := falhas || E'\nFALHOU: visitante le contact_requests';
    EXCEPTION WHEN OTHERS THEN NULL; END;
    total := total + 1;
    BEGIN
        INSERT INTO public.contact_requests (name, email, company, employees_range, consent_at) VALUES ('bot', 'b@b.b', 'b', 'Até 15', NOW());
        falhas := falhas || E'\nFALHOU: visitante gravou direto em contact_requests (so a Edge Function pode)';
    EXCEPTION WHEN OTHERS THEN NULL; END;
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
