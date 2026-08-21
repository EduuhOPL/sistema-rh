-- ==============================================================================
-- SCRIPT DE SEED MULTI-TENANT (LIMPEZA TOTAL E CADASTRO DAS EMPRESAS E CONTAS DEMO)
-- Autor: Engenheiro de Dados Sênior
-- Descrição: Zera todas as tabelas e cadastra as empresas do grupo econômico
--            e os 5 colaboradores com company_id vinculado.
-- ==============================================================================

SET search_path = public;

-- 1. LIMPEZA TOTAL DE DADOS TRANSACIONAIS
TRUNCATE TABLE public.background_jobs CASCADE;
TRUNCATE TABLE public.climate_surveys CASCADE;
TRUNCATE TABLE public.pdi_goals CASCADE;
TRUNCATE TABLE public.evaluations CASCADE;
TRUNCATE TABLE public.user_trainings CASCADE;
TRUNCATE TABLE public.training_modules CASCADE;
TRUNCATE TABLE public.trainings CASCADE;
TRUNCATE TABLE public.time_adjustments CASCADE;
TRUNCATE TABLE public.time_logs CASCADE;
TRUNCATE TABLE public.documents CASCADE;
TRUNCATE TABLE public.profiles CASCADE;
TRUNCATE TABLE public.companies CASCADE;

-- 2. CADASTRO DE EMPRESAS / FILIAIS (TENANTS)
-- UUID Fixo Empresa Matriz: 11111111-0000-0000-0000-000000000001
-- UUID Fixo Empresa Filial: 22222222-0000-0000-0000-000000000002

INSERT INTO public.companies (
    id, razao_social, nome_fantasia, cnpj, inscricao_estadual, endereco, timezone, tolerance_minutes, geofence_radius_meters
) VALUES 
(
    '11111111-0000-0000-0000-000000000001',
    'TechCorp Brasil Tecnologia e Servicos S.A.',
    'TechCorp Matriz SP',
    '12.345.678/0001-90',
    '110.220.330.440',
    '{"logradouro": "Av. Paulista", "numero": "1000", "bairro": "Bela Vista", "cidade": "Sao Paulo", "uf": "SP", "cep": "01310-100"}'::jsonb,
    'America/Sao_Paulo',
    10,
    300
),
(
    '22222222-0000-0000-0000-000000000002',
    'TechCorp Brasil Filial Rio Servicos Ltda.',
    'TechCorp Filial RJ',
    '12.345.678/0002-71',
    '880.990.110.220',
    '{"logradouro": "Av. Rio Branco", "numero": "156", "bairro": "Centro", "cidade": "Rio de Janeiro", "uf": "RJ", "cep": "20040-003"}'::jsonb,
    'America/Sao_Paulo',
    10,
    250
)
ON CONFLICT (id) DO UPDATE SET 
    razao_social = EXCLUDED.razao_social,
    nome_fantasia = EXCLUDED.nome_fantasia,
    cnpj = EXCLUDED.cnpj;

-- 3. CRIAÇÃO DOS 5 PERFIS DE DEMO VINCULADOS AO TENANT MATRIZ
INSERT INTO public.profiles (
    id, company_id, full_name, cpf, email, role, cargo, departamento, gestor_id, data_admissao, is_active
) VALUES 
('a1111111-1111-1111-1111-111111111111', '11111111-0000-0000-0000-000000000001', 'Mariana Oliveira', '111.222.333-44', 'admin@rh.com', 'RH_ADMIN', 'Diretora de Recursos Humanos', 'Recursos Humanos', NULL, '2020-01-15', TRUE),
('b2222222-2222-2222-2222-222222222222', '11111111-0000-0000-0000-000000000001', 'Carlos Eduardo Silva', '222.333.444-55', 'gestor@rh.com', 'GESTOR', 'Gerente de Engenharia', 'Tecnologia da Informação', 'a1111111-1111-1111-1111-111111111111', '2021-03-10', TRUE),
('c3333333-3333-3333-3333-333333333333', '11111111-0000-0000-0000-000000000001', 'Eduardo Souza', '333.444.555-66', 'colaborador1@rh.com', 'COLABORADOR', 'Engenheiro de Software Senior', 'Tecnologia da Informação', 'b2222222-2222-2222-2222-222222222222', '2022-06-01', TRUE),
('c4444444-4444-4444-4444-444444444444', '11111111-0000-0000-0000-000000000001', 'Beatriz Lima', '444.555.666-77', 'colaborador2@rh.com', 'COLABORADOR', 'UX/UI Designer', 'Produto & Design', 'b2222222-2222-2222-2222-222222222222', '2023-02-15', TRUE),
('c5555555-5555-5555-5555-555555555555', '11111111-0000-0000-0000-000000000001', 'Lucas Mendes', '555.666.777-88', 'colaborador3@rh.com', 'COLABORADOR', 'Analista Financeiro', 'Financeiro', 'b2222222-2222-2222-2222-222222222222', '2023-09-01', TRUE)
ON CONFLICT (id) DO UPDATE SET 
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    cargo = EXCLUDED.cargo,
    departamento = EXCLUDED.departamento,
    gestor_id = EXCLUDED.gestor_id,
    company_id = EXCLUDED.company_id;
