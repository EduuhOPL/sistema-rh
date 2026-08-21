-- ==============================================================================
-- SCHEMA DE BANCO DE DADOS POSTGRESQL / SUPABASE FOR HR SYSTEM (ENTERPRISE MULTI-TENANT)
-- Autor: Engenheiro de Dados Sênior
-- Descrição: DDL consolidado contendo suporte a múltiplos tenants (companies),
--            Fila de Jobs Assíncronos, Folha de Pagamento & eSocial, Recrutamento ATS,
--            Plano de Carreira & Sucessão, Benefícios, Diversidade & Inclusão (LGPD),
--            Controle de Ponto (Portaria 671), LMS, Férias e RLS.
-- ==============================================================================

-- 0. EXTENSÕES NECESSÁRIAS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. ENUMS E TIPOS
-- ==============================================================================

DROP TYPE IF EXISTS job_opening_status_enum CASCADE;
DROP TYPE IF EXISTS candidate_stage_enum CASCADE;
DROP TYPE IF EXISTS employment_type_enum CASCADE;
DROP TYPE IF EXISTS work_modality_enum CASCADE;
DROP TYPE IF EXISTS readiness_level_enum CASCADE;
DROP TYPE IF EXISTS benefit_category_enum CASCADE;
DROP TYPE IF EXISTS payslip_type_enum CASCADE;
DROP TYPE IF EXISTS payslip_item_type_enum CASCADE;
DROP TYPE IF EXISTS esocial_event_type_enum CASCADE;
DROP TYPE IF EXISTS esocial_status_enum CASCADE;
DROP TYPE IF EXISTS job_status_enum CASCADE;
DROP TYPE IF EXISTS job_type_enum CASCADE;
DROP TYPE IF EXISTS adjustment_status_enum CASCADE;
DROP TYPE IF EXISTS adjustment_type_enum CASCADE;
DROP TYPE IF EXISTS time_log_type_enum CASCADE;
DROP TYPE IF EXISTS validation_status_enum CASCADE;
DROP TYPE IF EXISTS document_type_enum CASCADE;
DROP TYPE IF EXISTS user_role_enum CASCADE;

-- Papéis de acesso
CREATE TYPE user_role_enum AS ENUM ('COLABORADOR', 'GESTOR', 'RH_ADMIN');

-- Documentos
CREATE TYPE document_type_enum AS ENUM (
    'RG', 'CPF', 'CNH', 'COMPROVANTE_RESIDENCIA', 
    'DIPLOMA', 'CONTRATO_TRABALHO', 'ATESTADO_MEDICO', 'OUTROS'
);
CREATE TYPE validation_status_enum AS ENUM ('PENDENTE', 'VALIDADO', 'REJEITADO');

-- Ponto Eletrônico (Portaria 671)
CREATE TYPE time_log_type_enum AS ENUM ('ENTRADA', 'SAIDA', 'PAUSA_INICIO', 'PAUSA_FIM');
CREATE TYPE adjustment_type_enum AS ENUM (
    'ESQUECIMENTO_PONTO', 'ATESTADO_MEDICO', 'SOLICITACAO_FOLGA', 'ERRO_SISTEMA', 'OUTROS'
);
CREATE TYPE adjustment_status_enum AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- Fila de Jobs Assíncronos
CREATE TYPE job_type_enum AS ENUM (
    'GENERATE_AEJ_REPORT',
    'EXPORT_BATCH_TIMESHEETS_PDF',
    'SEND_BULK_NOTIFICATIONS',
    'RECALCULATE_ANALYTICS_METRICS',
    'PROCESS_OCR_BATCH',
    'CALCULATE_PAYROLL_RUN',
    'GENERATE_ESOCIAL_BATCH'
);
CREATE TYPE job_status_enum AS ENUM (
    'QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'
);

-- Recrutamento & Seleção (ATS)
CREATE TYPE job_opening_status_enum AS ENUM ('DRAFT', 'OPEN', 'PAUSED', 'CLOSED', 'CANCELLED');
CREATE TYPE candidate_stage_enum AS ENUM (
    'INSCRITO', 'TRIAGEM_CV', 'ENTREVISTA_RH', 'TESTE_TECNICO', 'ENTREVISTA_GESTOR', 'PROPOSTA', 'CONTRATADO', 'DESQUALIFICADO'
);
CREATE TYPE employment_type_enum AS ENUM ('CLT', 'PJ', 'ESTAGIO', 'TEMPORARIO', 'JOVEM_APRENDIZ');
CREATE TYPE work_modality_enum AS ENUM ('PRESENCIAL', 'HIBRIDO', 'REMOTO');

-- Plano de Carreira e Sucessão
CREATE TYPE readiness_level_enum AS ENUM ('PRONTO_AGORA', '1_A_2_ANOS', '3_MAIS_ANOS', 'EM_EMERGENCIA');

-- Benefícios
CREATE TYPE benefit_category_enum AS ENUM (
    'TRANSPORTE', 'ALIMENTACAO_REFEICAO', 'SAUDE', 'ODONTOLOGICO', 'BEM_ESTAR', 'SEGURO_VIDA', 'OUTROS'
);

-- Folha de Pagamento & eSocial
CREATE TYPE payslip_type_enum AS ENUM ('FOLHA_MENSAL', 'ADIANTAMENTO', 'DECIMO_TERCEIRO_1', 'DECIMO_TERCEIRO_2', 'FERIAS', 'RESCISAO');
CREATE TYPE payslip_item_type_enum AS ENUM ('PROVENTO', 'DESCONTO', 'INFORMATIVA');
CREATE TYPE esocial_event_type_enum AS ENUM ('S-1200', 'S-1210', 'S-2200', 'S-2230', 'S-2299');
CREATE TYPE esocial_status_enum AS ENUM ('GERADO', 'ENVIADO', 'PROCESSADO_SUCESSO', 'ERRO_VALIDACAO');

-- ==============================================================================
-- 2. FUNÇÕES UTILITÁRIAS
-- ==============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 3. TABELAS DO SISTEMA
-- ==============================================================================

-- 3.0 TABELA: COMPANIES (Tenants)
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

-- 3.1 TABELA: PROFILES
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
    base_salary NUMERIC(10,2) DEFAULT 0.00,
    dependents_count INTEGER DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.2 TIME_LOGS & ADJUSTMENTS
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

-- 3.3 RECRUTAMENTO & SELEÇÃO (ATS) E PORTAL DO CANDIDATO
CREATE TABLE IF NOT EXISTS public.job_openings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    department VARCHAR(100) NOT NULL,
    employment_type employment_type_enum NOT NULL DEFAULT 'CLT',
    modality work_modality_enum NOT NULL DEFAULT 'HIBRIDO',
    location VARCHAR(150) NOT NULL DEFAULT 'São Paulo, SP',
    salary_min NUMERIC(10,2),
    salary_max NUMERIC(10,2),
    description TEXT NOT NULL,
    requirements TEXT NOT NULL,
    benefits_summary TEXT,
    openings_count INTEGER NOT NULL DEFAULT 1,
    status job_opening_status_enum NOT NULL DEFAULT 'OPEN',
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.candidate_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    job_id UUID NOT NULL REFERENCES public.job_openings(id) ON DELETE CASCADE,
    candidate_name VARCHAR(255) NOT NULL,
    candidate_email VARCHAR(255) NOT NULL,
    candidate_phone VARCHAR(50),
    linkedin_url TEXT,
    resume_url TEXT,
    current_stage candidate_stage_enum NOT NULL DEFAULT 'INSCRITO',
    rating_score NUMERIC(2,1) DEFAULT 0.0,
    salary_expectation NUMERIC(10,2),
    notes TEXT,
    interview_scheduled_at TIMESTAMPTZ,
    hired_profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.4 PLANO DE CARREIRA, COMPETÊNCIAS E SUCESSÃO
CREATE TABLE IF NOT EXISTS public.career_tracks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    track_name VARCHAR(150) NOT NULL,
    level_order INTEGER NOT NULL DEFAULT 1,
    role_title VARCHAR(150) NOT NULL,
    salary_range_min NUMERIC(10,2) NOT NULL,
    salary_range_max NUMERIC(10,2) NOT NULL,
    description TEXT,
    required_competencies JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.competencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL DEFAULT 'Técnica',
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.employee_competencies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    competency_id UUID NOT NULL REFERENCES public.competencies(id) ON DELETE CASCADE,
    proficiency_level INTEGER NOT NULL CHECK (proficiency_level BETWEEN 1 AND 5),
    assessed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, competency_id)
);

CREATE TABLE IF NOT EXISTS public.succession_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    key_role_title VARCHAR(150) NOT NULL,
    current_incumbent_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    successor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    readiness readiness_level_enum NOT NULL DEFAULT '1_A_2_ANOS',
    gap_analysis TEXT,
    development_actions TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.5 GESTÃO DE BENEFÍCIOS
CREATE TABLE IF NOT EXISTS public.benefits_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    category benefit_category_enum NOT NULL DEFAULT 'ALIMENTACAO_REFEICAO',
    provider_name VARCHAR(150) NOT NULL,
    cost_company NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    cost_employee NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    employee_discount_percentage NUMERIC(5,2) DEFAULT 0.00,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.6 FOLHA DE PAGAMENTO (PAYROLL) & ESOCIAL
CREATE TABLE IF NOT EXISTS public.payroll_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    reference_year INTEGER NOT NULL,
    reference_month INTEGER NOT NULL,
    run_type payslip_type_enum NOT NULL DEFAULT 'FOLHA_MENSAL',
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    total_gross NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_discounts NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_net NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_fgts NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_inss_patronal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    employees_count INTEGER NOT NULL DEFAULT 0,
    calculated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payslips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    payroll_run_id UUID NOT NULL REFERENCES public.payroll_runs(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reference_year INTEGER NOT NULL,
    reference_month INTEGER NOT NULL,
    base_salary NUMERIC(10,2) NOT NULL,
    total_earnings NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    total_deductions NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    net_salary NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    inss_discount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    irrf_discount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    fgts_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    fgts_base NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    inss_base NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    irrf_base NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payslip_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payslip_id UUID NOT NULL REFERENCES public.payslips(id) ON DELETE CASCADE,
    rubric_code VARCHAR(50) NOT NULL,
    description VARCHAR(255) NOT NULL,
    item_type payslip_item_type_enum NOT NULL,
    reference_quantity NUMERIC(6,2),
    amount NUMERIC(10,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.esocial_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    event_type esocial_event_type_enum NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reference_period VARCHAR(7) NOT NULL,
    status esocial_status_enum NOT NULL DEFAULT 'GERADO',
    receipt_number VARCHAR(100),
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.7 DIVERSIDADE & INCLUSÃO (LGPD)
CREATE TABLE IF NOT EXISTS public.diversity_demographics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    gender_identity VARCHAR(50),
    sexual_orientation VARCHAR(50),
    race_ethnicity VARCHAR(50),
    is_pcd BOOLEAN NOT NULL DEFAULT FALSE,
    pcd_type VARCHAR(100),
    consent_lgpd BOOLEAN NOT NULL DEFAULT TRUE,
    consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.8 BACKGROUND JOBS (MENSAGERIA ASSÍNCRONA)
CREATE TABLE IF NOT EXISTS public.background_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    job_type job_type_enum NOT NULL,
    status job_status_enum NOT NULL DEFAULT 'QUEUED',
    priority INTEGER NOT NULL DEFAULT 1,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    result JSONB,
    artifact_url TEXT,
    error_message TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,
    progress_percent INTEGER NOT NULL DEFAULT 0,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 4. SEGURANÇA E RLS MULTI-TENANT
-- ==============================================================================
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.succession_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.benefits_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslip_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esocial_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diversity_demographics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT company_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE POLICY "companies_policy" ON public.companies FOR SELECT USING (id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "profiles_policy" ON public.profiles FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "jobs_policy" ON public.job_openings FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "candidates_policy" ON public.candidate_applications FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "payroll_policy" ON public.payroll_runs FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "payslips_policy" ON public.payslips FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "benefits_policy" ON public.benefits_catalog FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "diversity_policy" ON public.diversity_demographics FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "background_jobs_policy" ON public.background_jobs FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
