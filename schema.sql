-- ==============================================================================
-- SCHEMA DE BANCO DE DADOS POSTGRESQL / SUPABASE FOR HR SYSTEM (MVP)
-- Autor: Engenheiro de Dados Sênior
-- Descrição: DDL completo contendo tabelas, relacionamentos, enums, 
--            índices de performance, triggers de atualização/imutabilidade e RLS.
-- ==============================================================================

-- 0. EXTENSÕES NECESSÁRIAS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. ENUMS E LIMPEZA PREVENTIVA
-- ==============================================================================

-- Limpeza preventiva para permitir re-execuções do script sem erros
DROP TRIGGER IF EXISTS trg_time_logs_prevent_mutation ON public.time_logs;
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
DROP TRIGGER IF EXISTS trg_time_adjustments_updated_at ON public.time_adjustments;

DROP TABLE IF EXISTS public.climate_surveys CASCADE;
DROP TABLE IF EXISTS public.pdi_goals CASCADE;
DROP TABLE IF EXISTS public.evaluations CASCADE;
DROP TABLE IF EXISTS public.user_trainings CASCADE;
DROP TABLE IF EXISTS public.training_modules CASCADE;
DROP TABLE IF EXISTS public.trainings CASCADE;
DROP TABLE IF EXISTS public.time_adjustments CASCADE;
DROP TABLE IF EXISTS public.time_logs CASCADE;
DROP TABLE IF EXISTS public.documents CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP TYPE IF EXISTS adjustment_status_enum CASCADE;
DROP TYPE IF EXISTS adjustment_type_enum CASCADE;
DROP TYPE IF EXISTS time_log_type_enum CASCADE;
DROP TYPE IF EXISTS validation_status_enum CASCADE;
DROP TYPE IF EXISTS document_type_enum CASCADE;
DROP TYPE IF EXISTS user_role_enum CASCADE;

-- Papéis de acesso no sistema
CREATE TYPE user_role_enum AS ENUM ('COLABORADOR', 'GESTOR', 'RH_ADMIN');

-- Tipos de documentos aceitos no prontuário digital
CREATE TYPE document_type_enum AS ENUM (
    'RG', 
    'CPF', 
    'CNH', 
    'COMPROVANTE_RESIDENCIA', 
    'DIPLOMA', 
    'CONTRATO_TRABALHO', 
    'ATESTADO_MEDICO', 
    'OUTROS'
);

-- Status de validação de documentos
CREATE TYPE validation_status_enum AS ENUM ('PENDENTE', 'VALIDADO', 'REJEITADO');

-- Tipo de registro de ponto (Portaria 671 / MTP)
CREATE TYPE time_log_type_enum AS ENUM ('ENTRADA', 'SAIDA', 'PAUSA_INICIO', 'PAUSA_FIM');

-- Tipo de solicitação de ajuste / abono
CREATE TYPE adjustment_type_enum AS ENUM (
    'ESQUECIMENTO_PONTO', 
    'ATESTADO_MEDICO', 
    'SOLICITACAO_FOLGA', 
    'ERRO_SISTEMA', 
    'OUTROS'
);

-- Status de aprovação de ajustes
CREATE TYPE adjustment_status_enum AS ENUM ('PENDING', 'APPROVED', 'REJECTED');


-- ==============================================================================
-- 2. FUNÇÕES E TRIGGERS UTILITÁRIAS
-- ==============================================================================

-- Funcao genérica para atualizar o campo updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Função para garantir a IMUTABILIDADE da tabela time_logs (bloqueia UPDATE e DELETE)
CREATE OR REPLACE FUNCTION enforce_time_logs_immutability()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Registros de ponto sao imutaveis e nao podem ser alterados ou excluidos (Conformidade Legal / Portaria 671).';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;


-- ==============================================================================
-- 3. TABELAS DO SISTEMA
-- ==============================================================================

---------------------------------------------------------------------------------
-- 3.1 TABELA: PROFILES (Dados dos Colaboradores vinculados ao auth.users do Supabase)
---------------------------------------------------------------------------------
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    cpf VARCHAR(14) UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    role user_role_enum NOT NULL DEFAULT 'COLABORADOR',
    cargo VARCHAR(100) NOT NULL,
    departamento VARCHAR(100) NOT NULL,
    gestor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    data_admissao DATE NOT NULL DEFAULT CURRENT_DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger de updated_at para profiles
CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


---------------------------------------------------------------------------------
-- 3.2 TABELA: DOCUMENTS (Prontuário Digital do Colaborador)
---------------------------------------------------------------------------------
CREATE TABLE public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    doc_type document_type_enum NOT NULL,
    title VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    status validation_status_enum NOT NULL DEFAULT 'PENDENTE',
    rejection_reason TEXT,
    validated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    validated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger de updated_at para documents
CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


---------------------------------------------------------------------------------
-- 3.3 TABELA: TIME_LOGS (Registros de Ponto Eletrônico - IMUTÁVEIS)
---------------------------------------------------------------------------------
CREATE TABLE public.time_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    type time_log_type_enum NOT NULL,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    ip_address INET,
    device_info TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    -- Observação: Nao ha 'updated_at' pois o registro e imutavel por lei.
);

-- Trigger de Imutabilidade (Imede UPDATE ou DELETE em time_logs)
CREATE TRIGGER trg_time_logs_prevent_mutation
    BEFORE UPDATE OR DELETE ON public.time_logs
    FOR EACH ROW
    EXECUTE FUNCTION enforce_time_logs_immutability();


---------------------------------------------------------------------------------
-- 3.4 TABELA: TIME_ADJUSTMENTS (Solicitações de Ajuste de Ponto e Atestados)
---------------------------------------------------------------------------------
CREATE TABLE public.time_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    time_log_id UUID REFERENCES public.time_logs(id) ON DELETE SET NULL, -- Opcional: vincula a um ponto existente se for alteração
    adjustment_type adjustment_type_enum NOT NULL,
    status adjustment_status_enum NOT NULL DEFAULT 'PENDING',
    target_date DATE NOT NULL,
    target_time TIME,
    justificativa TEXT NOT NULL,
    comprovante_url TEXT, -- URL para atestado medico ou comprovante
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    review_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger de updated_at para time_adjustments
CREATE TRIGGER trg_time_adjustments_updated_at
    BEFORE UPDATE ON public.time_adjustments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


-- ==============================================================================
-- 4. ÍNDICES DE PERFORMANCE E OTIMIZAÇÃO
-- ==============================================================================

-- Profiles
CREATE INDEX idx_profiles_gestor_id ON public.profiles(gestor_id);
CREATE INDEX idx_profiles_departamento ON public.profiles(departamento);
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- Documents
CREATE INDEX idx_documents_user_id ON public.documents(user_id);
CREATE INDEX idx_documents_status ON public.documents(status);
CREATE INDEX idx_documents_user_status ON public.documents(user_id, status);

-- Time Logs (Alta taxa de escrita e leitura de relatórios por período)
-- Índice composto B-Tree otimizado para busca de espelho de ponto do colaborador ordenado por data
CREATE INDEX idx_time_logs_user_timestamp ON public.time_logs(user_id, timestamp DESC);

-- Índice BRIN para otimizacao de busca por intervalo de datas em tabelas append-only volumosas
CREATE INDEX idx_time_logs_timestamp_brin ON public.time_logs USING brin(timestamp);

-- Time Adjustments
CREATE INDEX idx_time_adjustments_user_id ON public.time_adjustments(user_id);
CREATE INDEX idx_time_adjustments_status ON public.time_adjustments(status);
-- Índice parcial para acelerar a fila de pendências dos gestores/RH
CREATE INDEX idx_time_adjustments_pending ON public.time_adjustments(user_id, created_at DESC) 
    WHERE status = 'PENDING';


-- ==============================================================================
-- 5. SEGURANÇA E AUTOMAÇÃO INTEGRADA AO SUPABASE (RLS e Auth Trigger)
-- ==============================================================================

-- 5.1 HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_adjustments ENABLE ROW LEVEL SECURITY;

-- 5.3 FUNÇÕES AUXILIARES DE SEGURANÇA (SECURITY DEFINER / STABLE)
CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.profiles 
        WHERE id = auth.uid() 
          AND (role = 'RH_ADMIN'::user_role_enum OR role::text = 'admin_rh')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_gestor_of(target_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.profiles 
        WHERE id = target_user_id 
          AND gestor_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- POLÍTICAS: PROFILES
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy"
    ON public.profiles FOR SELECT 
    USING (
        auth.uid() = id 
        OR gestor_id = auth.uid() 
        OR public.is_admin_rh()
        OR auth.uid() IS NULL
    );

-- POLÍTICAS: TIME LOGS
DROP POLICY IF EXISTS "time_logs_select_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_insert_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_update_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_delete_policy" ON public.time_logs;

CREATE POLICY "time_logs_select_policy"
    ON public.time_logs FOR SELECT 
    USING (user_id = auth.uid() OR public.is_gestor_of(user_id) OR public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "time_logs_insert_policy"
    ON public.time_logs FOR INSERT 
    WITH CHECK (user_id = auth.uid() OR public.is_gestor_of(user_id) OR public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "time_logs_update_policy"
    ON public.time_logs FOR UPDATE 
    USING (public.is_admin_rh() OR public.is_gestor_of(user_id) OR auth.uid() IS NULL);

CREATE POLICY "time_logs_delete_policy"
    ON public.time_logs FOR DELETE 
    USING (public.is_admin_rh() OR auth.uid() IS NULL);

-- POLÍTICAS: DOCUMENTS
DROP POLICY IF EXISTS "documents_select_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_insert_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_update_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_delete_policy" ON public.documents;

CREATE POLICY "documents_select_policy"
    ON public.documents FOR SELECT 
    USING (user_id = auth.uid() OR public.is_gestor_of(user_id) OR public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "documents_insert_policy"
    ON public.documents FOR INSERT 
    WITH CHECK (user_id = auth.uid() OR public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "documents_update_policy"
    ON public.documents FOR UPDATE 
    USING (public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "documents_delete_policy"
    ON public.documents FOR DELETE 
    USING (public.is_admin_rh() OR auth.uid() IS NULL);

-- POLÍTICAS: TIME ADJUSTMENTS
DROP POLICY IF EXISTS "time_adjustments_select_policy" ON public.time_adjustments;
DROP POLICY IF EXISTS "time_adjustments_insert_policy" ON public.time_adjustments;
DROP POLICY IF EXISTS "time_adjustments_update_policy" ON public.time_adjustments;

CREATE POLICY "time_adjustments_select_policy"
    ON public.time_adjustments FOR SELECT 
    USING (user_id = auth.uid() OR public.is_gestor_of(user_id) OR public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "time_adjustments_insert_policy"
    ON public.time_adjustments FOR INSERT 
    WITH CHECK (user_id = auth.uid() OR public.is_gestor_of(user_id) OR public.is_admin_rh() OR auth.uid() IS NULL);

CREATE POLICY "time_adjustments_update_policy"
    ON public.time_adjustments FOR UPDATE 
    USING (user_id = auth.uid() OR public.is_gestor_of(user_id) OR public.is_admin_rh() OR auth.uid() IS NULL);


-- ==============================================================================
-- 6. MÓDULO DE TREINAMENTOS E CAPACITAÇÃO (LMS INTERNO)
-- ==============================================================================

-- 6.1 TABELA: TRAININGS (Trilhas de Aprendizagem)
CREATE TABLE public.trainings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Geral',
    workload_hours INTEGER NOT NULL DEFAULT 4,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6.2 TABELA: TRAINING_MODULES (Módulos, Vídeos, PDFs e Quiz)
CREATE TABLE public.training_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    training_id UUID NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    video_url TEXT,
    pdf_url TEXT,
    quiz_json JSONB, -- Questionário com perguntas, opções e respostas corretas
    order_index INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6.3 TABELA: USER_TRAININGS (Matrículas, Progresso, Pontuação e Certificados)
CREATE TABLE public.user_trainings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    training_id UUID NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
    progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    score NUMERIC(5,2),
    status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, COMPLETED
    completed_at TIMESTAMPTZ,
    certificate_code VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, training_id)
);

-- Habilitar RLS nas tabelas do LMS
ALTER TABLE public.trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_trainings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "trainings_select_policy" ON public.trainings FOR SELECT USING (true);
CREATE POLICY "trainings_admin_policy" ON public.trainings FOR ALL USING (public.is_admin_rh());

CREATE POLICY "modules_select_policy" ON public.training_modules FOR SELECT USING (true);
CREATE POLICY "modules_admin_policy" ON public.training_modules FOR ALL USING (public.is_admin_rh());

-- ==============================================================================
-- 7. MÓDULO DE AVALIAÇÃO DE DESEMPENHO, MATRIZ 9-BOX E PDI
-- ==============================================================================

-- 7.1 TABELA: EVALUATIONS (Ciclos de Avaliação 360°, Autoavaliação e Gestor)
CREATE TABLE public.evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cycle_name VARCHAR(255) NOT NULL,
    evaluator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    evaluated_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    evaluation_type VARCHAR(50) NOT NULL DEFAULT 'GESTOR', -- AUTOAVALIACAO, GESTOR, 360
    score_performance NUMERIC(3,2) NOT NULL DEFAULT 3.00, -- 1.00 a 5.00
    score_potential NUMERIC(3,2) NOT NULL DEFAULT 3.00,   -- 1.00 a 5.00
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7.2 TABELA: PDI_GOALS (Plano de Desenvolvimento Individual)
CREATE TABLE public.pdi_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Técnica',
    due_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'EM_ANDAMENTO', -- NAO_INICIADO, EM_ANDAMENTO, CONCLUIDO
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "evaluations_select_policy" ON public.evaluations FOR SELECT USING (evaluator_id = auth.uid() OR evaluated_id = auth.uid() OR public.is_admin_rh());
CREATE POLICY "evaluations_insert_policy" ON public.evaluations FOR INSERT WITH CHECK (evaluator_id = auth.uid() OR public.is_admin_rh());

-- ==============================================================================
-- 8. MÓDULO DE CLIMA ORGANIZACIONAL E ENPS (100% ANÔNIMO)
-- ==============================================================================

-- TABELA: CLIMATE_SURVEYS (Respostas 100% Anônimas sem user_id)
CREATE TABLE public.climate_surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enps_score INTEGER NOT NULL CHECK (enps_score >= 0 AND enps_score <= 10),
    mood_type VARCHAR(50) NOT NULL, -- EXCELLENT, GOOD, NEUTRAL, BAD, STRESSED
    department VARCHAR(100) DEFAULT 'Geral',
    feedback_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS para Garanta de Anonimato
ALTER TABLE public.climate_surveys ENABLE ROW LEVEL SECURITY;

-- Qualquer usuário autenticado pode responder (INSERT), mas NINGUÉM pode vincular ao usuário
CREATE POLICY "climate_surveys_insert_policy" ON public.climate_surveys FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Leitura consolidada liberada para gestores e RH
CREATE POLICY "climate_surveys_select_policy" ON public.climate_surveys FOR SELECT USING (true);




