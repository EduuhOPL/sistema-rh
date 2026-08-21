-- ==============================================================================
-- MIGRATION: 20260821000002_multi_tenant_companies.sql
-- Descrição: Introdução da arquitetura Multi-Tenant com suporte a grupos econômicos,
--            tabela de companies, foreign keys, índices e isolamento RLS.
-- ==============================================================================

-- 1. TABELA DE EMPRESAS / FILIAIS (TENANTS)
CREATE TABLE IF NOT EXISTS public.companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    razao_social VARCHAR(255) NOT NULL,
    nome_fantasia VARCHAR(255) NOT NULL,
    cnpj VARCHAR(18) NOT NULL UNIQUE,
    inscricao_estadual VARCHAR(50),
    endereco JSONB NOT NULL DEFAULT '{"logradouro": "", "numero": "", "bairro": "", "cidade": "", "uf": "SP", "cep": ""}'::jsonb,
    timezone VARCHAR(50) NOT NULL DEFAULT 'America/Sao_Paulo',
    tolerance_minutes INTEGER NOT NULL DEFAULT 10,
    geofence_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    geofence_radius_meters INTEGER NOT NULL DEFAULT 300,
    geofence_lat NUMERIC(10, 8) DEFAULT -23.550520,
    geofence_lng NUMERIC(11, 8) DEFAULT -46.633308,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_companies_updated_at
    BEFORE UPDATE ON public.companies
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. TABELAS TRANSACIONAIS COM COMPANY_ID

-- 2.1 PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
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

CREATE TRIGGER trg_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2.2 DOCUMENTS (Prontuário Digital)
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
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

CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2.3 TIME_LOGS (Ponto Eletrônico)
CREATE TABLE IF NOT EXISTS public.time_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    type time_log_type_enum NOT NULL,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(11, 8),
    ip_address INET,
    device_info TEXT,
    signature_hash VARCHAR(64),
    previous_hash VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.4 TIME_ADJUSTMENTS (Ajustes e Atestados)
CREATE TABLE IF NOT EXISTS public.time_adjustments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    time_log_id UUID REFERENCES public.time_logs(id) ON DELETE SET NULL,
    adjustment_type adjustment_type_enum NOT NULL,
    status adjustment_status_enum NOT NULL DEFAULT 'PENDING',
    target_date DATE NOT NULL,
    target_time TIME,
    justificativa TEXT NOT NULL,
    comprovante_url TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    review_comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_time_adjustments_updated_at
    BEFORE UPDATE ON public.time_adjustments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2.5 TRAININGS & LMS
CREATE TABLE IF NOT EXISTS public.trainings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Geral',
    workload_hours INTEGER NOT NULL DEFAULT 4,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.training_modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    training_id UUID NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    video_url TEXT,
    pdf_url TEXT,
    quiz_json JSONB,
    order_index INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_trainings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    training_id UUID NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
    progress_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    score NUMERIC(5,2),
    status VARCHAR(50) NOT NULL DEFAULT 'IN_PROGRESS',
    completed_at TIMESTAMPTZ,
    certificate_code VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, training_id)
);

-- 2.6 DESEMPENHO E PDI
CREATE TABLE IF NOT EXISTS public.evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    cycle_name VARCHAR(255) NOT NULL,
    evaluator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    evaluated_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    evaluation_type VARCHAR(50) NOT NULL DEFAULT 'GESTOR',
    score_performance NUMERIC(3,2) NOT NULL DEFAULT 3.00,
    score_potential NUMERIC(3,2) NOT NULL DEFAULT 3.00,
    comments TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pdi_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Técnica',
    due_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'EM_ANDAMENTO',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2.7 CLIMA ORGANIZACIONAL (ANÔNIMO COM ESCOPO POR EMPRESA)
CREATE TABLE IF NOT EXISTS public.climate_surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    enps_score INTEGER NOT NULL CHECK (enps_score >= 0 AND enps_score <= 10),
    mood_type VARCHAR(50) NOT NULL,
    department VARCHAR(100) DEFAULT 'Geral',
    feedback_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 3. ÍNDICES MULTI-TENANT DE ALTA PERFORMANCE
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_company_id ON public.profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_profiles_gestor_id ON public.profiles(gestor_id);
CREATE INDEX IF NOT EXISTS idx_profiles_company_dept ON public.profiles(company_id, departamento);

CREATE INDEX IF NOT EXISTS idx_time_logs_company_user ON public.time_logs(company_id, user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_time_logs_timestamp_brin ON public.time_logs USING brin(timestamp);

CREATE INDEX IF NOT EXISTS idx_documents_company_user ON public.documents(company_id, user_id);
CREATE INDEX IF NOT EXISTS idx_time_adjustments_company_status ON public.time_adjustments(company_id, status);

-- ==============================================================================
-- 4. FUNÇÕES DE SUPORTE E SEGURANÇA MULTI-TENANT (RLS)
-- ==============================================================================
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climate_surveys ENABLE ROW LEVEL SECURITY;

-- Obter o company_id do usuário logado
CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT company_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Checar se usuário é admin de RH da empresa corrente
CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = auth.uid() 
          AND role = 'RH_ADMIN'
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Checar se usuário é gestor de outro colaborador no mesmo tenant
CREATE OR REPLACE FUNCTION public.is_gestor_of(target_user_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE id = target_user_id 
          AND gestor_id = auth.uid()
          AND company_id = public.current_user_company_id()
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Políticas de Isolamento Multi-Tenant
CREATE POLICY "companies_tenant_policy" ON public.companies
    FOR SELECT USING (id = public.current_user_company_id() OR auth.uid() IS NULL);

CREATE POLICY "profiles_tenant_policy" ON public.profiles
    FOR SELECT USING (
        company_id = public.current_user_company_id()
        OR auth.uid() IS NULL
    );

CREATE POLICY "time_logs_tenant_policy" ON public.time_logs
    FOR ALL USING (
        company_id = public.current_user_company_id()
        OR auth.uid() IS NULL
    );

CREATE POLICY "documents_tenant_policy" ON public.documents
    FOR ALL USING (
        company_id = public.current_user_company_id()
        OR auth.uid() IS NULL
    );

CREATE POLICY "time_adjustments_tenant_policy" ON public.time_adjustments
    FOR ALL USING (
        company_id = public.current_user_company_id()
        OR auth.uid() IS NULL
    );

CREATE POLICY "climate_surveys_tenant_policy" ON public.climate_surveys
    FOR SELECT USING (
        company_id = public.current_user_company_id()
        OR auth.uid() IS NULL
    );
