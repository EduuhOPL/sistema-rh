-- ==============================================================================
-- EMPRESA DE DEMONSTRACAO (dados 100% FICTICIOS) - usada so para tirar prints do sistema
-- para a landing page. Rodar no SQL Editor. Depois das capturas, rode remove_demo_company.sql.
--
-- Nada aqui e real: nomes inventados, e-mails com dominio .invalid (nunca existem), CPFs sequenciais
-- obviamente ficticios (000.000.001-91 ...), CNPJ ficticio. A empresa fica ISENTA de cobranca.
-- Idempotente: se ja existir, avisa e nao duplica.
-- ==============================================================================
DO $$
DECLARE
    co UUID;
    ids UUID[] := ARRAY(SELECT gen_random_uuid() FROM generate_series(1, 12));
    names TEXT[] := ARRAY['Carla Mendes','Rafael Souza','Juliana Prado','Marcos Vieira','Patrícia Nogueira','Diego Almeida',
                          'Fernanda Costa','Bruno Teixeira','Larissa Rocha','Thiago Barbosa','Camila Duarte','Vinícius Moreira'];
    slugs TEXT[] := ARRAY['carla.mendes','rafael.souza','juliana.prado','marcos.vieira','patricia.nogueira','diego.almeida',
                          'fernanda.costa','bruno.teixeira','larissa.rocha','thiago.barbosa','camila.duarte','vinicius.moreira'];
    roles TEXT[] := ARRAY['RH_ADMIN','GESTOR','GESTOR','COLABORADOR','COLABORADOR','COLABORADOR','COLABORADOR','COLABORADOR','COLABORADOR','COLABORADOR','COLABORADOR','COLABORADOR'];
    cargos TEXT[] := ARRAY['Gerente de RH','Gerente de Tecnologia','Gerente Comercial','Desenvolvedor Sênior','Analista de Dados','Analista de Suporte',
                           'Executiva de Contas','Representante Comercial','Analista Financeiro','Assistente Administrativo','Analista de RH','Coordenador de Operações'];
    depts TEXT[] := ARRAY['Recursos Humanos','Tecnologia','Comercial','Tecnologia','Tecnologia','Tecnologia','Comercial','Comercial','Financeiro','Financeiro','Recursos Humanos','Operações'];
    salaries NUMERIC[] := ARRAY[12500,15800,14200,11800,8900,5200,7600,4800,7100,3900,6300,9800];
    admissions DATE[] := ARRAY['2022-03-14','2021-08-02','2022-01-10','2023-02-06','2023-09-18','2024-05-20','2023-06-12','2024-11-04','2022-10-03','2025-02-17','2024-01-15','2021-11-22']::date[];
    cpfs TEXT[] := ARRAY['000.000.001-91','000.000.002-72','000.000.003-53','000.000.004-34','000.000.005-15','000.000.006-04',
                         '000.000.007-87','000.000.008-68','000.000.009-49','000.000.010-82','000.000.011-63','000.000.012-44'];
    i INT; d DATE; k INT; ts TIMESTAMPTZ; drop_exit BOOLEAN;
    ptypes time_log_type_enum[] := ARRAY['ENTRADA','PAUSA_INICIO','PAUSA_FIM','SAIDA']::time_log_type_enum[];
    base_min INT[] := ARRAY[8*60, 12*60, 13*60, 17*60];
    jitter INT;
    moods TEXT[] := ARRAY['EXCELLENT','GOOD','GOOD','NEUTRAL','BAD','STRESSED'];
    dept_list TEXT[] := ARRAY['Tecnologia','Comercial','Financeiro','Recursos Humanos','Operações'];
    trn UUID[] := ARRAY(SELECT gen_random_uuid() FROM generate_series(1, 3));
    ben UUID[] := ARRAY(SELECT gen_random_uuid() FROM generate_series(1, 3));
BEGIN
    IF EXISTS (SELECT 1 FROM public.companies WHERE cnpj = '45.000.001/0001-74') THEN
        RAISE EXCEPTION 'A empresa de demonstracao ja existe. Rode remove_demo_company.sql antes de recriar.';
    END IF;

    INSERT INTO public.companies (razao_social, nome_fantasia, cnpj)
    VALUES ('Empresa Demonstração Ltda', 'Empresa Demonstração (DEMO)', '45.000.001/0001-74')
    RETURNING id INTO co;

    UPDATE public.subscriptions SET is_exempt = TRUE WHERE company_id = co;

    -- ------------------------------------------------------------ pessoas
    FOR i IN 1..12 LOOP
        INSERT INTO public.profiles (id, company_id, full_name, cpf, email, role, cargo, departamento, data_admissao, base_salary, dependents_count)
        VALUES (ids[i], co, names[i], cpfs[i], slugs[i] || '@demo.gridrh.invalid', roles[i]::user_role_enum, cargos[i], depts[i],
                admissions[i], salaries[i], (i % 3));
    END LOOP;
    UPDATE public.profiles SET gestor_id = ids[2] WHERE company_id = co AND departamento = 'Tecnologia' AND role = 'COLABORADOR';
    UPDATE public.profiles SET gestor_id = ids[3] WHERE company_id = co AND departamento = 'Comercial' AND role = 'COLABORADOR';
    UPDATE public.profiles SET gestor_id = ids[1] WHERE company_id = co AND gestor_id IS NULL AND id <> ids[1];

    -- ------------------------------------------------------------ ponto (setembro/2026, horario "de parede" em UTC como o espelho exibe)
    FOR i IN 2..12 LOOP
        FOR d IN SELECT g::date FROM generate_series('2026-09-01'::date, '2026-09-21'::date, '1 day') g LOOP
            CONTINUE WHEN EXTRACT(dow FROM d) IN (0, 6) OR d = '2026-09-07';   -- fim de semana e feriado
            drop_exit := ((i * EXTRACT(day FROM d)::int) % 37 = 0);            -- alguns dias com batida faltando
            FOR k IN 1..4 LOOP
                CONTINUE WHEN k = 4 AND drop_exit;
                jitter := CASE k
                    WHEN 1 THEN (i * 7 + EXTRACT(day FROM d)::int * 3) % 14
                    WHEN 2 THEN (i + EXTRACT(day FROM d)::int) % 10
                    WHEN 3 THEN (i * 2 + EXTRACT(day FROM d)::int) % 12
                    ELSE (i * 5 + EXTRACT(day FROM d)::int * 2) % 25 END;
                ts := (d::timestamp + make_interval(mins => base_min[k] + jitter)) AT TIME ZONE 'UTC';
                -- hoje: so o que ja passou e so parte da equipe (presenca ~80%)
                CONTINUE WHEN d = '2026-09-21' AND (ts > NOW() OR i IN (6, 10));
                INSERT INTO public.time_logs (company_id, user_id, timestamp, type, device_info)
                VALUES (co, ids[i], ts, ptypes[k], 'DEMO');
            END LOOP;
        END LOOP;
    END LOOP;

    -- tratamentos de ponto: 1 aprovado (colaborador 5) e 2 pendentes
    INSERT INTO public.time_adjustments (company_id, user_id, adjustment_type, target_date, target_time, slot, justificativa, status, reviewed_by, reviewed_at, review_comment)
    VALUES (co, ids[5], 'ESQUECIMENTO_PONTO', '2026-09-10', '17:30', 'SAIDA_2', '[Saída 2 (Fim Expediente)]: Esqueci de registrar a saída.', 'APPROVED', ids[1], NOW(), 'Tratamento aprovado'),
           (co, ids[8], 'ESQUECIMENTO_PONTO', '2026-09-15', '08:10', 'ENTRADA_1', '[Entrada 1 (Início Expediente)]: Aparelho sem sinal na entrada.', 'PENDING', NULL, NULL, NULL),
           (co, ids[10], 'ATESTADO_MEDICO', '2026-09-17', '09:00', 'ENTRADA_1', '[Entrada 1 (Início Expediente)]: Consulta médica pela manhã.', 'PENDING', NULL, NULL, NULL);

    -- ------------------------------------------------------------ avaliacoes (9-box) e PDI
    INSERT INTO public.evaluations (company_id, cycle_name, evaluator_id, evaluated_id, evaluation_type, score_performance, score_potential, comments)
    SELECT co, 'Ciclo Anual de Desempenho 2026', v.ev, ids[v.ix], 'GESTOR', v.perf, v.pot, v.txt
    FROM (VALUES
        (4, ids[2], 4.6, 4.4, 'Entrega consistente e boa liderança técnica no ciclo.'),
        (5, ids[2], 4.2, 4.8, 'Alto potencial: propõe melhorias e aprende rápido.'),
        (6, ids[2], 3.0, 3.2, 'Atende o esperado; pode evoluir em autonomia.'),
        (7, ids[3], 4.4, 3.4, 'Ótimos resultados de venda no trimestre.'),
        (8, ids[3], 2.4, 3.6, 'Precisa de acompanhamento nas metas.'),
        (9, ids[1], 3.8, 3.9, 'Sólida nas rotinas financeiras.'),
        (10, ids[1], 2.8, 2.2, 'Em adaptação à função.'),
        (11, ids[1], 4.0, 3.0, 'Boa condução dos processos de RH.'),
        (12, ids[1], 4.5, 2.8, 'Referência operacional; pouco interesse em gestão.')
    ) AS v(ix, ev, perf, pot, txt);

    INSERT INTO public.pdi_goals (company_id, user_id, title, description, category, due_date, status)
    VALUES (co, ids[4], 'Certificação em arquitetura de software', 'Concluir trilha e prova de certificação.', 'Técnica', '2026-12-15', 'EM_ANDAMENTO'),
           (co, ids[5], 'Curso de estatística aplicada', 'Base para modelos de previsão de turnover.', 'Técnica', '2026-11-30', 'EM_ANDAMENTO'),
           (co, ids[7], 'Negociação avançada', 'Workshop de negociação com grandes contas.', 'Comportamental', '2026-10-20', 'NAO_INICIADO'),
           (co, ids[9], 'Fechamento contábil mensal', 'Dominar o fechamento sem apoio.', 'Técnica', '2026-09-30', 'CONCLUIDO'),
           (co, ids[12], 'Liderança de equipes', 'Programa de formação de líderes.', 'Comportamental', '2027-02-15', 'NAO_INICIADO');

    -- ------------------------------------------------------------ clima e eNPS
    FOR i IN 1..40 LOOP
        INSERT INTO public.climate_surveys (company_id, enps_score, mood_type, department, created_at)
        VALUES (co, 4 + (i * 7) % 7, moods[1 + (i * 5) % 6], dept_list[1 + (i % 5)], NOW() - make_interval(days => (i * 3) % 40));
    END LOOP;

    -- ------------------------------------------------------------ beneficios, ferias, treinamentos
    INSERT INTO public.benefits_catalog (id, company_id, name, category, provider_name, cost_company, cost_employee, description)
    VALUES (ben[1], co, 'Vale-refeição', 'ALIMENTACAO_REFEICAO', 'Operadora Exemplo', 800.00, 0.00, 'Cartão refeição mensal.'),
           (ben[2], co, 'Plano de saúde', 'SAUDE', 'Seguradora Exemplo', 650.00, 120.00, 'Cobertura ambulatorial e hospitalar.'),
           (ben[3], co, 'Vale-transporte', 'TRANSPORTE', 'Operadora Exemplo', 300.00, 0.00, 'Crédito mensal de transporte.');
    INSERT INTO public.employee_benefits (company_id, user_id, benefit_id, status, monthly_allowance)
    SELECT co, ids[n], ben[b], 'ATIVO', CASE b WHEN 1 THEN 800 WHEN 2 THEN 650 ELSE 300 END
    FROM generate_series(4, 12) n, generate_series(1, 3) b
    WHERE (n + b) % 2 = 0 OR b = 1;

    INSERT INTO public.vacation_requests (company_id, user_id, start_date, end_date, days_count, status)
    VALUES (co, ids[4], '2026-10-05', '2026-10-19', 15, 'APROVADO'),
           (co, ids[9], '2026-11-03', '2026-11-17', 15, 'PENDENTE'),
           (co, ids[12], '2026-09-14', '2026-09-25', 12, 'EM_GOZO');

    INSERT INTO public.trainings (id, company_id, title, description, category, workload_hours, created_by)
    VALUES (trn[1], co, 'Segurança da informação e LGPD', 'Boas práticas no tratamento de dados pessoais.', 'Compliance', 4, ids[1]),
           (trn[2], co, 'Liderança e feedback', 'Como conduzir conversas de desenvolvimento.', 'Gestão', 6, ids[1]),
           (trn[3], co, 'Excel para análise de dados', 'Tabelas dinâmicas e visualização.', 'Técnica', 8, ids[1]);
    INSERT INTO public.user_trainings (company_id, user_id, training_id, progress_percent, status, completed_at)
    SELECT co, ids[n], trn[t], CASE WHEN (n + t) % 3 = 0 THEN 100 ELSE 30 + ((n * t * 11) % 60) END,
           CASE WHEN (n + t) % 3 = 0 THEN 'COMPLETED' ELSE 'IN_PROGRESS' END,
           CASE WHEN (n + t) % 3 = 0 THEN NOW() - make_interval(days => n) END
    FROM generate_series(4, 12) n, generate_series(1, 3) t
    WHERE (n + t) % 2 = 0;

    -- ------------------------------------------------------------ vagas
    INSERT INTO public.job_openings (company_id, title, department, description, requirements, salary_min, salary_max, status, created_by)
    VALUES (co, 'Desenvolvedor(a) Pleno', 'Tecnologia', 'Atuar no desenvolvimento e evolução dos produtos.', 'Experiência com APIs e bancos relacionais.', 8000, 11000, 'OPEN', ids[2]),
           (co, 'Executivo(a) de Contas', 'Comercial', 'Relacionamento e expansão de carteira.', 'Vivência em vendas B2B.', 5000, 7500, 'OPEN', ids[3]);

    -- ------------------------------------------------------------ trilha de auditoria (eventos de exemplo)
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details, created_at)
    VALUES (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'LOGIN', 'Autenticação Supabase Auth', 'Login bem-sucedido via e-mail e senha.', NOW() - interval '2 hours'),
           (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'VIEW', 'Folha de pagamento', 'Abertura da tela de folha (salários, holerites e CPF).', NOW() - interval '110 minutes'),
           (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'UPDATE', 'time_adjustments', 'Colunas alteradas: status, reviewed_by, reviewed_at', NOW() - interval '1 day'),
           (co, ids[2], slugs[2] || '@demo.gridrh.invalid', 'INSERT', 'evaluations', NULL, NOW() - interval '1 day 3 hours'),
           (co, ids[2], slugs[2] || '@demo.gridrh.invalid', 'VIEW', 'Ficha do colaborador Marcos Vieira', 'Consulta à ficha individual (feedbacks, avaliações, PDI).', NOW() - interval '2 days'),
           (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'EXPORT', 'Exportação de dados pessoais de Diego Almeida', 'RH exportou os dados do titular (LGPD Art. 18).', NOW() - interval '3 days'),
           (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'INSERT', 'vacation_requests', NULL, NOW() - interval '3 days 2 hours'),
           (co, ids[3], slugs[3] || '@demo.gridrh.invalid', 'LOGIN', 'Autenticação Supabase Auth', 'Login bem-sucedido via e-mail e senha.', NOW() - interval '4 days'),
           (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'UPDATE', 'profiles', 'Colunas alteradas: cargo, departamento', NOW() - interval '5 days'),
           (co, ids[1], slugs[1] || '@demo.gridrh.invalid', 'VIEW', 'Documento pessoal', 'Visualização de arquivo: comprovante-residencia.pdf', NOW() - interval '6 days');

    RAISE NOTICE 'Empresa de demonstracao criada: %', co;
END $$;

SELECT c.id AS empresa_demo, c.nome_fantasia,
       (SELECT count(*) FROM public.profiles WHERE company_id = c.id) AS pessoas,
       (SELECT count(*) FROM public.time_logs WHERE company_id = c.id) AS batidas
FROM public.companies c WHERE c.cnpj = '45.000.001/0001-74';
