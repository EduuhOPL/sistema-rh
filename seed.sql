-- ==============================================================================
-- SCRIPT DE SEED (DADOS DEMONSTRATIVOS FICTÍCIOS FOR HR SYSTEM / SUPABASE)
-- Autor: Engenheiro de Dados Sênior
-- Descrição: Insere usuários no auth.users e public.profiles, gera 7 dias de 
--            registros de ponto imutáveis e solicitações de ajuste.
-- ==============================================================================

SET search_path = public, auth, extensions;

-- 1. LIMPEZA PREVENTIVA DE DADOS ANTERIORES (OPCIONAL PARA POPULAÇÃO LIMPA)
TRUNCATE TABLE public.time_adjustments CASCADE;
-- Nota: time_logs e imutável via trigger, desabilitamos temporariamente o trigger durante o seed
ALTER TABLE public.time_logs DISABLE TRIGGER trg_time_logs_prevent_mutation;
TRUNCATE TABLE public.time_logs CASCADE;
ALTER TABLE public.time_logs ENABLE TRIGGER trg_time_logs_prevent_mutation;

DELETE FROM public.profiles WHERE email LIKE '%@rh.com';
DELETE FROM auth.users WHERE email LIKE '%@rh.com';


-- ==============================================================================
-- 2. CRIAÇÃO DOS USUÁRIOS NO SUPABASE AUTH & PROFILES
-- ==============================================================================

-- UUIDs Fixos Determinísticos para Testes
-- Admin RH:      a1111111-1111-1111-1111-111111111111
-- Gestor:        b2222222-2222-2222-2222-222222222222
-- Colaborador 1: c3333333-3333-3333-3333-333333333333
-- Colaborador 2: c4444444-4444-4444-4444-444444444444
-- Colaborador 3: c5555555-5555-5555-5555-555555555555

-- 2.1 INSERÇÃO EM auth.users (Supabase Auth Schema)
INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_user_meta_data, created_at, updated_at
) VALUES 
-- 1 Admin RH
('a1111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@rh.com', extensions.crypt('123456', extensions.gen_salt('bf')), NOW(), '{"full_name":"Mariana Oliveira","role":"RH_ADMIN","cargo":"Diretora de RH","departamento":"Recursos Humanos"}', NOW(), NOW()),

-- 1 Gestor
('b2222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'gestor@rh.com', extensions.crypt('123456', extensions.gen_salt('bf')), NOW(), '{"full_name":"Carlos Eduardo Silva","role":"GESTOR","cargo":"Gerente de Engenharia","departamento":"Tecnologia da Informação"}', NOW(), NOW()),

-- 3 Colaboradores
('c3333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'colaborador1@rh.com', extensions.crypt('123456', extensions.gen_salt('bf')), NOW(), '{"full_name":"Eduardo Souza","role":"COLABORADOR","cargo":"Engenheiro de Software Sênior","departamento":"Tecnologia da Informação"}', NOW(), NOW()),

('c4444444-4444-4444-4444-444444444444', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'colaborador2@rh.com', extensions.crypt('123456', extensions.gen_salt('bf')), NOW(), '{"full_name":"Beatriz Lima","role":"COLABORADOR","cargo":"UX/UI Designer","departamento":"Produto & Design"}', NOW(), NOW()),

('c5555555-5555-5555-5555-555555555555', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'colaborador3@rh.com', extensions.crypt('123456', extensions.gen_salt('bf')), NOW(), '{"full_name":"Lucas Mendes","role":"COLABORADOR","cargo":"Analista Financeiro","departamento":"Financeiro"}', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;


-- 2.2 INSERÇÃO / ATUALIZAÇÃO EM public.profiles
INSERT INTO public.profiles (
    id, full_name, cpf, email, role, cargo, departamento, gestor_id, data_admissao, is_active
) VALUES 
('a1111111-1111-1111-1111-111111111111', 'Mariana Oliveira', '111.222.333-44', 'admin@rh.com', 'RH_ADMIN', 'Diretora de RH', 'Recursos Humanos', NULL, '2020-01-10', TRUE),
('b2222222-2222-2222-2222-222222222222', 'Carlos Eduardo Silva', '222.333.444-55', 'gestor@rh.com', 'GESTOR', 'Gerente de Engenharia', 'Tecnologia da Informação', 'a1111111-1111-1111-1111-111111111111', '2021-03-15', TRUE),
('c3333333-3333-3333-3333-333333333333', 'Eduardo Souza', '333.444.555-66', 'colaborador1@rh.com', 'COLABORADOR', 'Engenheiro de Software Sênior', 'Tecnologia da Informação', 'b2222222-2222-2222-2222-222222222222', '2022-06-01', TRUE),
('c4444444-4444-4444-4444-444444444444', 'Beatriz Lima', '444.555.666-77', 'colaborador2@rh.com', 'COLABORADOR', 'UX/UI Designer', 'Produto & Design', 'b2222222-2222-2222-2222-222222222222', '2023-02-15', TRUE),
('c5555555-5555-5555-5555-555555555555', 'Lucas Mendes', '555.666.777-88', 'colaborador3@rh.com', 'COLABORADOR', 'Analista Financeiro', 'Financeiro', 'b2222222-2222-2222-2222-222222222222', '2023-08-10', TRUE)
ON CONFLICT (id) DO UPDATE SET 
    role = EXCLUDED.role,
    gestor_id = EXCLUDED.gestor_id;


-- ==============================================================================
-- 3. REGISTROS DE PONTO DOS ÚLTIMOS 7 DIAS (public.time_logs)
-- ==============================================================================

-- Desabilita temporariamente a trigger de imutabilidade para a carga inicial
ALTER TABLE public.time_logs DISABLE TRIGGER trg_time_logs_prevent_mutation;

-- Inserção de pontos regulares dos últimos 7 dias para Eduardo Souza (Colaborador 1)
INSERT INTO public.time_logs (user_id, timestamp, type, latitude, longitude, ip_address, device_info) VALUES
-- Dia -6
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '6 days' + TIME '08:00:00', 'ENTRADA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '6 days' + TIME '12:00:00', 'PAUSA_INICIO', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '6 days' + TIME '13:00:00', 'PAUSA_FIM', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '6 days' + TIME '17:00:00', 'SAIDA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),

-- Dia -5
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '5 days' + TIME '07:55:00', 'ENTRADA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '5 days' + TIME '12:05:00', 'PAUSA_INICIO', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '5 days' + TIME '13:00:00', 'PAUSA_FIM', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '5 days' + TIME '17:10:00', 'SAIDA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),

-- Dia -4 (Cenário: Batida Ímpar / Esquecimento de Saída para testes)
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '4 days' + TIME '08:02:00', 'ENTRADA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '4 days' + TIME '12:00:00', 'PAUSA_INICIO', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '4 days' + TIME '13:00:00', 'PAUSA_FIM', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),

-- Dia -3
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '3 days' + TIME '08:00:00', 'ENTRADA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '3 days' + TIME '12:00:00', 'PAUSA_INICIO', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '3 days' + TIME '13:00:00', 'PAUSA_FIM', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),
('c3333333-3333-3333-3333-333333333333', CURRENT_DATE - INTERVAL '3 days' + TIME '17:00:00', 'SAIDA', -23.550520, -46.633308, '192.168.1.10', 'Mozilla/5.0 (Windows NT 10.0)'),

-- Dia -2 (Beatriz Lima)
('c4444444-4444-4444-4444-444444444444', CURRENT_DATE - INTERVAL '2 days' + TIME '08:00:00', 'ENTRADA', -23.550520, -46.633308, '192.168.1.20', 'Mozilla/5.0 (Macintosh)'),
('c4444444-4444-4444-4444-444444444444', CURRENT_DATE - INTERVAL '2 days' + TIME '17:00:00', 'SAIDA', -23.550520, -46.633308, '192.168.1.20', 'Mozilla/5.0 (Macintosh)'),

-- Dia -1 (Lucas Mendes)
('c5555555-5555-5555-5555-555555555555', CURRENT_DATE - INTERVAL '1 day' + TIME '08:30:00', 'ENTRADA', -23.550520, -46.633308, '192.168.1.30', 'Mozilla/5.0 (X11; Linux)'),
('c5555555-5555-5555-5555-555555555555', CURRENT_DATE - INTERVAL '1 day' + TIME '17:30:00', 'SAIDA', -23.550520, -46.633308, '192.168.1.30', 'Mozilla/5.0 (X11; Linux)');

-- Reabilita a trigger de imutabilidade
ALTER TABLE public.time_logs ENABLE TRIGGER trg_time_logs_prevent_mutation;


-- ==============================================================================
-- 4. SOLICITAÇÕES DE AJUSTE DE PONTO (public.time_adjustments)
-- ==============================================================================

INSERT INTO public.time_adjustments (
    user_id, adjustment_type, status, target_date, target_time, justificativa, comprovante_url, reviewed_by, reviewed_at, review_comment
) VALUES 
-- 1 Solicitação PENDENTE (Beatriz Lima - Atestado Médico)
(
    'c4444444-4444-4444-4444-444444444444',
    'ATESTADO_MEDICO',
    'PENDING',
    CURRENT_DATE - INTERVAL '2 days',
    '17:00:00',
    'Consulta médica no período da tarde. Anexando declaração de comparecimento.',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    NULL,
    NULL,
    NULL
),

-- 1 Solicitação APROVADA (Eduardo Souza - Esquecimento de Ponto)
(
    'c3333333-3333-3333-3333-333333333333',
    'ESQUECIMENTO_PONTO',
    'APPROVED',
    CURRENT_DATE - INTERVAL '4 days',
    '17:00:00',
    'Esqueci de bater a saída do expediente devido à reunião presencial com cliente.',
    NULL,
    'b2222222-2222-2222-2222-222222222222',
    NOW() - INTERVAL '3 days',
    'Ajuste aprovado conforme alinhado com o gestor.'
),

-- 1 Solicitação RECUSADA (Lucas Mendes - Folga sem aviso prévio)
(
    'c5555555-5555-5555-5555-555555555555',
    'SOLICITACAO_FOLGA',
    'REJECTED',
    CURRENT_DATE - INTERVAL '1 day',
    '08:00:00',
    'Solicitação de folga compensatória do banco de horas.',
    NULL,
    'b2222222-2222-2222-2222-222222222222',
    NOW() - INTERVAL '1 day',
    'Favor agendar folga com antecedência de 48h conforme política interna.'
);
