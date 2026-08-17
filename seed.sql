-- ==============================================================================
-- SCRIPT DE SEED (LIMPEZA TOTAL E CADASTRO EXCLUSIVO DAS CONTAS DEMO)
-- Autor: Engenheiro de Dados Sênior
-- Descrição: Zera todas as tabelas de registros de ponto, ajustes e documentos, 
--            mantendo EXCLUSIVAMENTE as 5 contas de demonstração principais.
-- ==============================================================================

SET search_path = public;

-- 1. DESATIVA TEMPORARIAMENTE A TRIGGER DE IMUTABILIDADE PARA LIMPEZA COMPLETA
DROP TRIGGER IF EXISTS trg_time_logs_prevent_mutation ON public.time_logs;

-- 2. LIMPEZA TOTAL DE REGISTROS DE PONTO, AJUSTES E DOCUMENTOS
TRUNCATE TABLE public.time_adjustments CASCADE;
TRUNCATE TABLE public.time_logs CASCADE;
TRUNCATE TABLE public.documents CASCADE;

-- Remove perfis antigos se houver
DELETE FROM public.profiles WHERE email NOT IN (
    'admin@rh.com',
    'gestor@rh.com',
    'colaborador1@rh.com',
    'colaborador2@rh.com',
    'colaborador3@rh.com'
);


-- ==============================================================================
-- 3. CRIAÇÃO/ATUALIZAÇÃO EXCLUSIVA DAS 5 CONTAS DE DEMONSTRAÇÃO
-- ==============================================================================

-- UUIDs Fixos Determinísticos para Testes
-- Admin RH:      a1111111-1111-1111-1111-111111111111
-- Gestor:        b2222222-2222-2222-2222-222222222222
-- Colaborador 1: c3333333-3333-3333-3333-333333333333
-- Colaborador 2: c4444444-4444-4444-4444-444444444444
-- Colaborador 3: c5555555-5555-5555-5555-555555555555

INSERT INTO public.profiles (
    id, full_name, cpf, email, role, cargo, departamento, gestor_id, data_admissao, is_active
) VALUES 
('a1111111-1111-1111-1111-111111111111', 'Mariana Oliveira', '111.222.333-44', 'admin@rh.com', 'RH_ADMIN', 'Diretora de Recursos Humanos', 'Recursos Humanos', NULL, '2020-01-15', TRUE),
('b2222222-2222-2222-2222-222222222222', 'Carlos Eduardo Silva', '222.333.444-55', 'gestor@rh.com', 'GESTOR', 'Gerente de Engenharia', 'Tecnologia da Informação', 'a1111111-1111-1111-1111-111111111111', '2021-03-10', TRUE),
('c3333333-3333-3333-3333-333333333333', 'Eduardo Souza', '333.444.555-66', 'colaborador1@rh.com', 'COLABORADOR', 'Engenheiro de Software Sênior', 'Tecnologia da Informação', 'b2222222-2222-2222-2222-222222222222', '2022-06-01', TRUE),
('c4444444-4444-4444-4444-444444444444', 'Beatriz Lima', '444.555.666-77', 'colaborador2@rh.com', 'COLABORADOR', 'UX/UI Designer', 'Produto & Design', 'b2222222-2222-2222-2222-222222222222', '2023-02-15', TRUE),
('c5555555-5555-5555-5555-555555555555', 'Lucas Mendes', '555.666.777-88', 'colaborador3@rh.com', 'COLABORADOR', 'Analista Financeiro', 'Financeiro', 'b2222222-2222-2222-2222-222222222222', '2023-09-01', TRUE)
ON CONFLICT (id) DO UPDATE SET 
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    cargo = EXCLUDED.cargo,
    departamento = EXCLUDED.departamento,
    gestor_id = EXCLUDED.gestor_id;
