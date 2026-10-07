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

DROP TYPE IF EXISTS vacation_status_enum CASCADE;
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
CREATE TYPE vacation_status_enum AS ENUM ('PENDENTE', 'APROVADO', 'EM_GOZO', 'CONCLUIDO', 'RECUSADO');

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

-- Checa se o usuário atual é RH_ADMIN
CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'RH_ADMIN'
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Checa se o usuário atual é gestor direto do colaborador alvo
CREATE OR REPLACE FUNCTION public.is_gestor_of(target_user_id UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = target_user_id AND gestor_id = auth.uid()
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Checa se o usuário atual é GESTOR ou RH_ADMIN (qualquer gestor da empresa,
-- não só o gestor direto — usado para aprovações de férias/benefícios/docs)
CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('GESTOR', 'RH_ADMIN')
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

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
    allow_offline_clockin BOOLEAN NOT NULL DEFAULT TRUE,
    banco_horas_rule VARCHAR(20) NOT NULL DEFAULT 'MENSAL',
    alert_manager_overtime BOOLEAN NOT NULL DEFAULT TRUE,
    alert_unjustified_absence BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.1 TABELA: PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
    -- Sem DEFAULT em instalações antigas: a Admissão Digital cria o registro
    -- do candidato como pendente (is_active=false) antes de existir um login
    -- em auth.users. Ver supabase/migrations/20260916000002_profiles_id_default.sql.
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    full_name VARCHAR(255) NOT NULL,
    cpf VARCHAR(14) UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    role user_role_enum NOT NULL DEFAULT 'COLABORADOR',
    cargo VARCHAR(100) NOT NULL,
    departamento VARCHAR(100) NOT NULL,
    gestor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    data_admissao DATE NOT NULL DEFAULT CURRENT_DATE,
    birth_date DATE,
    rg_number VARCHAR(20),
    mother_name VARCHAR(255),
    base_salary NUMERIC(10,2) DEFAULT 0.00,
    dependents_count INTEGER DEFAULT 0,
    is_platform_owner BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    -- Hash bcrypt do PIN de 4 dígitos do REP-P (Portaria 671). Nulo até a
    -- primeira batida de ponto, que cadastra o PIN por confiança no primeiro
    -- uso — ver register_and_sign_time_punch().
    pin_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3.1b DOCUMENTS (Prontuário Digital)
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
    expiration_date DATE,
    requires_signature BOOLEAN NOT NULL DEFAULT FALSE,
    is_signed BOOLEAN NOT NULL DEFAULT FALSE,
    signed_at TIMESTAMPTZ,
    signed_ip INET,
    signed_user_agent TEXT,
    signature_hash VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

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

-- Registro e assinatura criptográfica imutável de ponto no servidor (Portaria
-- 671 MTP / REP-P). Verifica o PIN individual de 4 dígitos por confiança no
-- primeiro uso (mesmo padrão do dispositivo confiável): a primeira batida
-- de cada colaborador cadastra o hash do PIN, as seguintes exigem
-- correspondência exata — sem isso, qualquer sequência de 4 dígitos bateria
-- o ponto, quebrando a exigência de autenticação por PIN da Portaria 671.
CREATE OR REPLACE FUNCTION public.register_and_sign_time_punch(
    p_type time_log_type_enum,
    p_pin TEXT,
    p_latitude NUMERIC DEFAULT 0,
    p_longitude NUMERIC DEFAULT 0,
    p_device_info TEXT DEFAULT 'WEB_BROWSER'
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_company_id UUID;
    v_stored_pin_hash TEXT;
    v_new_id UUID;
    v_timestamp TIMESTAMPTZ;
    v_previous_hash TEXT;
    v_raw_payload TEXT;
    v_signature_hash TEXT;
    v_inserted_record RECORD;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado. Operação negada (Portaria 671).'
            USING ERRCODE = '42501';
    END IF;

    IF p_pin IS NULL OR length(p_pin) != 4 OR p_pin !~ '^[0-9]{4}$' THEN
        RAISE EXCEPTION 'PIN inválido: são exigidos exatamente 4 dígitos numéricos.'
            USING ERRCODE = '22023';
    END IF;

    SELECT company_id, pin_hash INTO v_company_id, v_stored_pin_hash
    FROM public.profiles
    WHERE id = v_user_id;

    IF v_company_id IS NULL THEN
        RAISE EXCEPTION 'Perfil do colaborador ou empresa não encontrada.'
            USING ERRCODE = 'P0002';
    END IF;

    IF v_stored_pin_hash IS NULL THEN
        UPDATE public.profiles
        SET pin_hash = crypt(p_pin, gen_salt('bf'))
        WHERE id = v_user_id;
    ELSIF crypt(p_pin, v_stored_pin_hash) != v_stored_pin_hash THEN
        RAISE EXCEPTION 'PIN incorreto.' USING ERRCODE = '28P01';
    END IF;

    v_new_id := gen_random_uuid();
    v_timestamp := NOW();

    SELECT signature_hash INTO v_previous_hash
    FROM public.time_logs
    WHERE user_id = v_user_id
    ORDER BY timestamp DESC, created_at DESC
    LIMIT 1;

    IF v_previous_hash IS NULL OR v_previous_hash = '' THEN
        v_previous_hash := 'GENESIS_BLOCK_2026';
    END IF;

    v_raw_payload := v_new_id::text || '|' ||
                     v_user_id::text || '|' ||
                     p_type::text || '|' ||
                     to_char(v_timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' ||
                     COALESCE(p_latitude, 0)::text || '|' ||
                     COALESCE(p_longitude, 0)::text || '|' ||
                     COALESCE(p_device_info, 'DEV_DEFAULT') || '|' ||
                     v_previous_hash;

    v_signature_hash := encode(digest(v_raw_payload, 'sha256'), 'hex');

    INSERT INTO public.time_logs (
        id, company_id, user_id, timestamp, type, latitude, longitude,
        device_info, previous_hash, signature_hash, created_at
    ) VALUES (
        v_new_id, v_company_id, v_user_id, v_timestamp, p_type, p_latitude, p_longitude,
        p_device_info, v_previous_hash, v_signature_hash, v_timestamp
    )
    RETURNING * INTO v_inserted_record;

    RETURN jsonb_build_object(
        'id', v_inserted_record.id,
        'company_id', v_inserted_record.company_id,
        'user_id', v_inserted_record.user_id,
        'timestamp', v_inserted_record.timestamp,
        'type', v_inserted_record.type,
        'latitude', v_inserted_record.latitude,
        'longitude', v_inserted_record.longitude,
        'device_info', v_inserted_record.device_info,
        'previous_hash', v_inserted_record.previous_hash,
        'signature_hash', v_inserted_record.signature_hash,
        'alg', 'SHA-256-SERVER',
        'created_at', v_inserted_record.created_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) TO authenticated;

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

-- 3.2b LMS, DESEMPENHO/PDI E CLIMA ORGANIZACIONAL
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

CREATE TABLE IF NOT EXISTS public.climate_surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    enps_score INTEGER NOT NULL CHECK (enps_score >= 0 AND enps_score <= 10),
    mood_type VARCHAR(50) NOT NULL,
    department VARCHAR(100) DEFAULT 'Geral',
    feedback_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

CREATE TABLE IF NOT EXISTS public.employee_benefits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    benefit_id UUID NOT NULL REFERENCES public.benefits_catalog(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'ATIVO',
    monthly_allowance NUMERIC(10,2),
    opt_in_date DATE NOT NULL DEFAULT CURRENT_DATE,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, benefit_id)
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

-- 3.7a TRILHA DE AUDITORIA
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_email VARCHAR(255) NOT NULL,
    action_type VARCHAR(20) NOT NULL,
    target_resource VARCHAR(255) NOT NULL,
    details TEXT,
    device_info TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_company_created ON public.audit_logs(company_id, created_at DESC);

-- 3.7b GESTÃO DE FÉRIAS (CLT ART. 129-153)
CREATE TABLE IF NOT EXISTS public.vacation_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_count INTEGER NOT NULL,
    abono_pecuniario BOOLEAN NOT NULL DEFAULT FALSE,
    advance_thirteenth BOOLEAN NOT NULL DEFAULT FALSE,
    status vacation_status_enum NOT NULL DEFAULT 'PENDENTE',
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdi_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.climate_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_benefits ENABLE ROW LEVEL SECURITY;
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
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacation_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.platform_owner_context (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.platform_owner_context ENABLE ROW LEVEL SECURITY;  -- sem policies: so via funcoes

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner),
        (SELECT company_id FROM public.profiles WHERE id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE POLICY "companies_policy" ON public.companies FOR SELECT USING (id = public.current_user_company_id());
CREATE POLICY "companies_update_policy" ON public.companies FOR UPDATE
    USING (id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (id = public.current_user_company_id() AND public.is_admin_rh());
CREATE POLICY "profiles_tenant_policy" ON public.profiles FOR SELECT USING (company_id = public.current_user_company_id());
CREATE POLICY "profiles_insert_policy" ON public.profiles FOR INSERT WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "profiles_update_policy" ON public.profiles FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "time_logs_tenant_policy" ON public.time_logs FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "time_adjustments_tenant_policy" ON public.time_adjustments FOR ALL USING (company_id = public.current_user_company_id());

-- Nota: documents já nasce com a policy final
-- (dono do registro OU gestor/RH_ADMIN — ver 20260909000003_tighten_rls_owner_or_admin.sql).
CREATE POLICY "documents_owner_or_admin_policy" ON public.documents FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "climate_surveys_select_policy" ON public.climate_surveys FOR SELECT USING (company_id = public.current_user_company_id());
CREATE POLICY "climate_surveys_insert_policy" ON public.climate_surveys FOR INSERT WITH CHECK (company_id = public.current_user_company_id());

-- Carreira & Sucessão (ver 20260918000001_career_succession_policies.sql)
CREATE POLICY "career_tracks_select_policy" ON public.career_tracks
    FOR SELECT USING (company_id = public.current_user_company_id());
CREATE POLICY "career_tracks_write_policy" ON public.career_tracks
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "succession_plans_policy" ON public.succession_plans
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "competencies_select_policy" ON public.competencies
    FOR SELECT USING (company_id = public.current_user_company_id());
CREATE POLICY "competencies_write_policy" ON public.competencies
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "employee_competencies_select_policy" ON public.employee_competencies
    FOR SELECT USING (
        company_id = public.current_user_company_id()
        AND (user_id = auth.uid() OR public.is_manager_or_admin())
    );
CREATE POLICY "employee_competencies_write_policy" ON public.employee_competencies
    FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "trainings_policy" ON public.trainings FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "training_modules_policy" ON public.training_modules FOR ALL USING (
    training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id())
);
CREATE POLICY "user_trainings_policy" ON public.user_trainings FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "evaluations_policy" ON public.evaluations FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "pdi_goals_policy" ON public.pdi_goals FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "employee_benefits_owner_or_admin_policy" ON public.employee_benefits FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

CREATE POLICY "jobs_policy" ON public.job_openings FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "candidates_policy" ON public.candidate_applications FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "payroll_policy" ON public.payroll_runs FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "payslips_policy" ON public.payslips FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "payslip_items_policy" ON public.payslip_items FOR ALL USING (
    EXISTS (SELECT 1 FROM public.payslips p WHERE p.id = payslip_items.payslip_id AND p.company_id = public.current_user_company_id())
);
CREATE POLICY "esocial_events_policy" ON public.esocial_events FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "benefits_policy" ON public.benefits_catalog FOR ALL USING (company_id = public.current_user_company_id());
CREATE POLICY "diversity_select_policy" ON public.diversity_demographics FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_admin_rh()));
CREATE POLICY "diversity_insert_policy" ON public.diversity_demographics FOR INSERT
    WITH CHECK (company_id = public.current_user_company_id() AND user_id = auth.uid());
CREATE POLICY "diversity_update_policy" ON public.diversity_demographics FOR UPDATE
    USING (company_id = public.current_user_company_id() AND user_id = auth.uid())
    WITH CHECK (company_id = public.current_user_company_id() AND user_id = auth.uid());
CREATE POLICY "vacation_requests_owner_or_admin_policy" ON public.vacation_requests FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

-- Linhas anonimizadas (sem user_id) para os indicadores agregados de D&I,
-- visíveis a qualquer colaborador da empresa mesmo com a RLS acima
-- restringindo a leitura das linhas brutas de diversity_demographics.
CREATE OR REPLACE FUNCTION public.get_diversity_metrics_rows()
RETURNS TABLE (
    gender_identity VARCHAR(50),
    race_ethnicity VARCHAR(50),
    is_pcd BOOLEAN,
    role user_role_enum,
    base_salary NUMERIC(10,2)
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
    SELECT d.gender_identity, d.race_ethnicity, d.is_pcd, p.role, p.base_salary
    FROM public.diversity_demographics d
    JOIN public.profiles p ON p.id = d.user_id
    WHERE d.company_id = public.current_user_company_id();
$$;
-- audit_logs: ver 20260918000003_audit_coverage.sql (policies + triggers no final do arquivo)
CREATE POLICY "background_jobs_policy" ON public.background_jobs FOR ALL USING (company_id = public.current_user_company_id());

-- Provisionamento de novas empresas clientes: só o dono da plataforma
-- (is_platform_owner = TRUE) pode chamar esta função. O admin da empresa
-- cliente precisa já ter sido criado em Authentication > Add User antes.
CREATE OR REPLACE FUNCTION public.provision_client_company(
    p_admin_email TEXT,
    p_razao_social VARCHAR(255),
    p_nome_fantasia VARCHAR(255),
    p_cnpj VARCHAR(18),
    p_admin_full_name VARCHAR(255),
    p_admin_cargo VARCHAR(100) DEFAULT 'Administrador de RH'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller_is_owner BOOLEAN;
    v_target_user_id UUID;
    v_new_company_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT is_platform_owner INTO v_caller_is_owner
    FROM public.profiles
    WHERE id = auth.uid();

    IF v_caller_is_owner IS NOT TRUE THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma pode provisionar novas empresas.' USING ERRCODE = '42501';
    END IF;

    SELECT id INTO v_target_user_id FROM auth.users WHERE email = p_admin_email;

    IF v_target_user_id IS NULL THEN
        RAISE EXCEPTION 'Nenhuma conta de autenticação encontrada para o e-mail %. Crie o usuário primeiro em Supabase > Authentication > Add User.', p_admin_email
            USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_target_user_id) THEN
        RAISE EXCEPTION 'Este usuário já possui um perfil e uma empresa associada.' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.companies (razao_social, nome_fantasia, cnpj)
    VALUES (p_razao_social, p_nome_fantasia, p_cnpj)
    RETURNING id INTO v_new_company_id;

    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento)
    VALUES (v_target_user_id, v_new_company_id, p_admin_full_name, p_admin_email, 'RH_ADMIN', p_admin_cargo, 'Recursos Humanos');

    RETURN jsonb_build_object(
        'company_id', v_new_company_id,
        'admin_user_id', v_target_user_id,
        'nome_fantasia', p_nome_fantasia
    );
END;
$$;

REVOKE ALL ON FUNCTION public.provision_client_company(TEXT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provision_client_company(TEXT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) TO authenticated;

-- ==============================================================================
-- 5. INTEGRIDADE E IMUTABILIDADE DE PONTO (PORTARIA 671 MTP / REP-P)
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.fn_enforce_time_log_integrity()
RETURNS TRIGGER AS $$
DECLARE
    v_actual_prev_hash TEXT;
    v_canonical_payload TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.id IS NULL THEN
            NEW.id := gen_random_uuid();
        END IF;

        IF NEW.timestamp IS NULL THEN
            NEW.timestamp := NOW();
        END IF;

        IF NEW.created_at IS NULL THEN
            NEW.created_at := NEW.timestamp;
        END IF;

        IF NEW.company_id IS NULL THEN
            SELECT company_id INTO NEW.company_id 
            FROM public.profiles 
            WHERE id = NEW.user_id;
        END IF;

        SELECT signature_hash INTO v_actual_prev_hash
        FROM public.time_logs
        WHERE user_id = NEW.user_id
        ORDER BY timestamp DESC, created_at DESC
        LIMIT 1;

        IF v_actual_prev_hash IS NULL OR v_actual_prev_hash = '' THEN
            v_actual_prev_hash := 'GENESIS_BLOCK_2026';
        END IF;

        NEW.previous_hash := v_actual_prev_hash;

        v_canonical_payload := NEW.id::text || '|' || 
                               NEW.user_id::text || '|' || 
                               NEW.type::text || '|' || 
                               to_char(NEW.timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || 
                               COALESCE(NEW.latitude, 0)::text || '|' || 
                               COALESCE(NEW.longitude, 0)::text || '|' || 
                               COALESCE(NEW.device_info, 'DEV_DEFAULT') || '|' || 
                               NEW.previous_hash;

        NEW.signature_hash := encode(digest(v_canonical_payload, 'sha256'), 'hex');

        RETURN NEW;

    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.id IS DISTINCT FROM NEW.id OR
           OLD.user_id IS DISTINCT FROM NEW.user_id OR
           OLD.company_id IS DISTINCT FROM NEW.company_id OR
           OLD.timestamp IS DISTINCT FROM NEW.timestamp OR
           OLD.type IS DISTINCT FROM NEW.type OR
           OLD.previous_hash IS DISTINCT FROM NEW.previous_hash OR
           OLD.signature_hash IS DISTINCT FROM NEW.signature_hash OR
           OLD.latitude IS DISTINCT FROM NEW.latitude OR
           OLD.longitude IS DISTINCT FROM NEW.longitude THEN
            RAISE EXCEPTION 'Violação de Imutabilidade: Registros de ponto eletrônico (REP-P) não podem ser alterados após a gravação (Portaria 671 MTP).'
                USING ERRCODE = '23514';
        END IF;

        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_time_logs_integrity ON public.time_logs;
CREATE TRIGGER trg_time_logs_integrity
    BEFORE INSERT OR UPDATE ON public.time_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_enforce_time_log_integrity();

CREATE OR REPLACE FUNCTION public.audit_time_log_chain(p_user_id UUID)
RETURNS TABLE (
    log_id UUID,
    log_timestamp TIMESTAMPTZ,
    log_type time_log_type_enum,
    stored_signature_hash VARCHAR(64),
    computed_signature_hash VARCHAR(64),
    stored_previous_hash VARCHAR(64),
    expected_previous_hash VARCHAR(64),
    is_valid BOOLEAN,
    status_reason TEXT
) AS $$
DECLARE
    r RECORD;
    v_expected_prev TEXT := 'GENESIS_BLOCK_2026';
    v_recomputed TEXT;
    v_payload TEXT;
    v_block_valid BOOLEAN;
    v_reason TEXT;
BEGIN
    -- Apenas o proprio usuario ou gestor/RH da mesma empresa (antes: qualquer visitante)
    IF auth.uid() IS NULL OR NOT (
        p_user_id = auth.uid()
        OR (public.is_manager_or_admin() AND EXISTS (
            SELECT 1 FROM public.profiles WHERE id = p_user_id AND company_id = public.current_user_company_id()))
    ) THEN
        RAISE EXCEPTION 'Acesso negado.' USING ERRCODE = '42501';
    END IF;
    FOR r IN (
        SELECT *
        FROM public.time_logs
        WHERE user_id = p_user_id
        ORDER BY timestamp ASC, created_at ASC
    ) LOOP
        v_payload := r.id::text || '|' || 
                     r.user_id::text || '|' || 
                     r.type::text || '|' || 
                     to_char(r.timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || 
                     COALESCE(r.latitude, 0)::text || '|' || 
                     COALESCE(r.longitude, 0)::text || '|' || 
                     COALESCE(r.device_info, 'DEV_DEFAULT') || '|' || 
                     r.previous_hash;

        v_recomputed := encode(digest(v_payload, 'sha256'), 'hex');

        IF r.previous_hash != v_expected_prev THEN
            v_block_valid := FALSE;
            v_reason := 'Quebra de encadeamento: previous_hash não corresponde ao signature_hash anterior';
        ELSIF r.signature_hash != v_recomputed THEN
            v_block_valid := FALSE;
            v_reason := 'Assinatura inválida: signature_hash armazenado diverge do cálculo canônico SHA-256';
        ELSE
            v_block_valid := TRUE;
            v_reason := 'OK - Bloco íntegro e verificado';
        END IF;

        log_id := r.id;
        log_timestamp := r.timestamp;
        log_type := r.type;
        stored_signature_hash := r.signature_hash;
        computed_signature_hash := v_recomputed;
        stored_previous_hash := r.previous_hash;
        expected_previous_hash := v_expected_prev;
        is_valid := v_block_valid;
        status_reason := v_reason;
        RETURN NEXT;

        v_expected_prev := r.signature_hash;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ==============================================================================
-- 6. RATE LIMITING & DISPOSITIVOS CONFIÁVEIS (SERVER-SIDE PROTECTION)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.security_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier TEXT NOT NULL,
    action TEXT NOT NULL,
    bucket_timestamps TIMESTAMPTZ[] NOT NULL DEFAULT ARRAY[]::TIMESTAMPTZ[],
    locked_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_rate_limit_identifier_action UNIQUE (identifier, action)
);

ALTER TABLE public.security_rate_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rate_limits_admin_only" ON public.security_rate_limits FOR ALL USING (public.is_admin_rh());

CREATE TABLE IF NOT EXISTS public.user_trusted_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    fingerprint_hash VARCHAR(64) NOT NULL,
    device_name TEXT NOT NULL DEFAULT 'Dispositivo Pessoal',
    user_agent TEXT,
    is_trusted BOOLEAN NOT NULL DEFAULT TRUE,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_device_fingerprint UNIQUE (user_id, fingerprint_hash)
);

ALTER TABLE public.user_trusted_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_trusted_devices_policy" ON public.user_trusted_devices
    FOR ALL USING (user_id = auth.uid() OR public.is_admin_rh() OR public.is_gestor_of(user_id));

CREATE OR REPLACE FUNCTION public.check_rate_limit(
    p_identifier TEXT,
    p_action TEXT,
    p_max_requests INT,
    p_window_seconds INT,
    p_lockout_seconds INT DEFAULT 0
)
RETURNS JSONB AS $$
DECLARE
    v_now TIMESTAMPTZ := NOW();
    v_window_interval INTERVAL := (p_window_seconds || ' seconds')::interval;
    v_lockout_interval INTERVAL := (p_lockout_seconds || ' seconds')::interval;
    v_threshold TIMESTAMPTZ := v_now - v_window_interval;
    v_record public.security_rate_limits%ROWTYPE;
    v_filtered_timestamps TIMESTAMPTZ[];
    v_locked_until TIMESTAMPTZ;
    v_remaining INT;
    v_retry_after INT;
BEGIN
    SELECT * INTO v_record
    FROM public.security_rate_limits
    WHERE identifier = p_identifier AND action = p_action
    FOR UPDATE;

    IF NOT FOUND THEN
        INSERT INTO public.security_rate_limits (identifier, action, bucket_timestamps, locked_until, updated_at)
        VALUES (p_identifier, p_action, ARRAY[v_now], NULL, v_now)
        RETURNING * INTO v_record;

        RETURN jsonb_build_object(
            'allowed', TRUE,
            'remaining', p_max_requests - 1,
            'total_limit', p_max_requests,
            'is_locked_out', FALSE,
            'retry_after_seconds', 0
        );
    END IF;

    IF v_record.locked_until IS NOT NULL AND v_record.locked_until > v_now THEN
        v_retry_after := CEIL(EXTRACT(EPOCH FROM (v_record.locked_until - v_now)))::INT;
        RETURN jsonb_build_object(
            'allowed', FALSE,
            'remaining', 0,
            'total_limit', p_max_requests,
            'is_locked_out', TRUE,
            'retry_after_seconds', v_retry_after
        );
    END IF;

    SELECT ARRAY_AGG(ts ORDER BY ts ASC)
    INTO v_filtered_timestamps
    FROM UNNEST(v_record.bucket_timestamps) AS ts
    WHERE ts > v_threshold;

    IF v_filtered_timestamps IS NULL THEN
        v_filtered_timestamps := ARRAY[]::TIMESTAMPTZ[];
    END IF;

    IF ARRAY_LENGTH(v_filtered_timestamps, 1) >= p_max_requests THEN
        IF p_lockout_seconds > 0 THEN
            v_locked_until := v_now + v_lockout_interval;
            v_retry_after := p_lockout_seconds;
        ELSE
            v_locked_until := NULL;
            v_retry_after := CEIL(EXTRACT(EPOCH FROM ((v_filtered_timestamps[1] + v_window_interval) - v_now)))::INT;
        END IF;

        UPDATE public.security_rate_limits
        SET bucket_timestamps = v_filtered_timestamps,
            locked_until = v_locked_until,
            updated_at = v_now
        WHERE id = v_record.id;

        RETURN jsonb_build_object(
            'allowed', FALSE,
            'remaining', 0,
            'total_limit', p_max_requests,
            'is_locked_out', (p_lockout_seconds > 0),
            'retry_after_seconds', GREATEST(v_retry_after, 1)
        );
    END IF;

    v_filtered_timestamps := ARRAY_APPEND(v_filtered_timestamps, v_now);
    v_remaining := p_max_requests - ARRAY_LENGTH(v_filtered_timestamps, 1);

    UPDATE public.security_rate_limits
    SET bucket_timestamps = v_filtered_timestamps,
        locked_until = NULL,
        updated_at = v_now
    WHERE id = v_record.id;

    RETURN jsonb_build_object(
        'allowed', TRUE,
        'remaining', v_remaining,
        'total_limit', p_max_requests,
        'is_locked_out', FALSE,
        'retry_after_seconds', 0
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.register_trusted_device(
    p_fingerprint_hash TEXT,
    p_device_name TEXT DEFAULT 'Dispositivo',
    p_user_agent TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_company_id UUID;
    v_device RECORD;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT company_id INTO v_company_id FROM public.profiles WHERE id = v_user_id;

    INSERT INTO public.user_trusted_devices (
        user_id,
        company_id,
        fingerprint_hash,
        device_name,
        user_agent,
        is_trusted,
        last_used_at
    ) VALUES (
        v_user_id,
        v_company_id,
        p_fingerprint_hash,
        COALESCE(p_device_name, 'Dispositivo'),
        p_user_agent,
        TRUE,
        NOW()
    )
    ON CONFLICT (user_id, fingerprint_hash) DO UPDATE
    SET last_used_at = NOW(),
        device_name = EXCLUDED.device_name
    RETURNING * INTO v_device;

    RETURN jsonb_build_object(
        'id', v_device.id,
        'user_id', v_device.user_id,
        'fingerprint_hash', v_device.fingerprint_hash,
        'device_name', v_device.device_name,
        'is_trusted', v_device.is_trusted,
        'last_used_at', v_device.last_used_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_device_trusted(
    p_user_id UUID,
    p_fingerprint_hash TEXT
)
RETURNS BOOLEAN AS $$
    SELECT p_user_id = auth.uid() AND EXISTS (
        SELECT 1
        FROM public.user_trusted_devices
        WHERE user_id = p_user_id
          AND fingerprint_hash = p_fingerprint_hash
          AND is_trusted = TRUE
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- -----------------------------------------------------------------------------
-- RPCs ATÔMICAS PARA CONSUMO E ATUALIZAÇÃO DE BACKGROUND JOBS
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_next_background_job(
    p_company_id UUID DEFAULT NULL
)
RETURNS SETOF public.background_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_job public.background_jobs%ROWTYPE;
    v_scoped_company_id UUID;
BEGIN
    IF auth.role() = 'service_role' THEN
        v_scoped_company_id := p_company_id;
    ELSE
        IF auth.uid() IS NULL THEN
            RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
        END IF;

        SELECT company_id INTO v_scoped_company_id
        FROM public.profiles
        WHERE id = auth.uid();

        IF v_scoped_company_id IS NULL THEN
            RAISE EXCEPTION 'Perfil ou empresa do usuário não encontrados.' USING ERRCODE = 'P0002';
        END IF;
    END IF;

    SELECT *
    INTO v_job
    FROM public.background_jobs
    WHERE status = 'QUEUED'
      AND (v_scoped_company_id IS NULL OR company_id = v_scoped_company_id)
    ORDER BY priority DESC, created_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED;

    IF FOUND THEN
        UPDATE public.background_jobs
        SET status = 'PROCESSING',
            started_at = NOW(),
            attempts = attempts + 1,
            updated_at = NOW()
        WHERE id = v_job.id
        RETURNING * INTO v_job;

        RETURN NEXT v_job;
    END IF;

    RETURN;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_job_progress(
    p_job_id UUID,
    p_progress_percent INTEGER,
    p_status job_status_enum DEFAULT 'PROCESSING',
    p_result JSONB DEFAULT NULL,
    p_artifact_url TEXT DEFAULT NULL,
    p_error_message TEXT DEFAULT NULL
)
RETURNS public.background_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_job public.background_jobs%ROWTYPE;
    v_caller_company_id UUID;
BEGIN
    IF auth.role() <> 'service_role' THEN
        IF auth.uid() IS NULL THEN
            RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
        END IF;

        SELECT company_id INTO v_caller_company_id
        FROM public.profiles
        WHERE id = auth.uid();

        IF NOT EXISTS (
            SELECT 1 FROM public.background_jobs
            WHERE id = p_job_id AND company_id = v_caller_company_id
        ) THEN
            RAISE EXCEPTION 'Job % não encontrado ou não pertence à empresa do usuário.', p_job_id
                USING ERRCODE = '42501';
        END IF;
    END IF;

    UPDATE public.background_jobs
    SET progress_percent = COALESCE(p_progress_percent, progress_percent),
        status = p_status,
        result = COALESCE(p_result, result),
        artifact_url = COALESCE(p_artifact_url, artifact_url),
        error_message = p_error_message,
        completed_at = CASE WHEN p_status IN ('COMPLETED', 'FAILED', 'CANCELLED') THEN NOW() ELSE completed_at END,
        updated_at = NOW()
    WHERE id = p_job_id
    RETURNING * INTO v_job;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Job ID % não encontrado.', p_job_id;
    END IF;

    RETURN v_job;
END;
$$;

-- Feedbacks de gestao (ver 20260918000002_employee_feedbacks.sql) - somente GESTOR/RH_ADMIN
CREATE TABLE IF NOT EXISTS public.employee_feedbacks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
    employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    category VARCHAR(30) NOT NULL DEFAULT 'GERAL'
        CHECK (category IN ('POSITIVO', 'DESENVOLVIMENTO', 'ATENCAO', 'GERAL')),
    content TEXT NOT NULL CHECK (length(btrim(content)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employee_feedbacks_employee ON public.employee_feedbacks(employee_id, created_at DESC);

ALTER TABLE public.employee_feedbacks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "employee_feedbacks_select_policy" ON public.employee_feedbacks;
DROP POLICY IF EXISTS "employee_feedbacks_insert_policy" ON public.employee_feedbacks;
DROP POLICY IF EXISTS "employee_feedbacks_delete_policy" ON public.employee_feedbacks;

CREATE POLICY "employee_feedbacks_select_policy" ON public.employee_feedbacks
    FOR SELECT USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "employee_feedbacks_insert_policy" ON public.employee_feedbacks
    FOR INSERT WITH CHECK (
        company_id = public.current_user_company_id()
        AND public.is_manager_or_admin()
        AND author_id = auth.uid()
    );
-- Sem UPDATE: feedback e registro historico. Apagar: so o autor ou RH_ADMIN.
CREATE POLICY "employee_feedbacks_delete_policy" ON public.employee_feedbacks
    FOR DELETE USING (
        company_id = public.current_user_company_id()
        AND (author_id = auth.uid() OR public.is_admin_rh())
    );

-- Cobertura de auditoria (ver 20260918000003_audit_coverage.sql)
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

-- Troca de empresa do dono + blindagem de profiles (ver 20260918000004_platform_owner_company_switch.sql)
-- O perfil do proprio usuario continua legivel mesmo atuando em outra empresa
DROP POLICY IF EXISTS "profiles_self_select_policy" ON public.profiles;
CREATE POLICY "profiles_self_select_policy" ON public.profiles FOR SELECT USING (id = auth.uid());

-- Auditoria: company_id passa a vir da empresa ativa (o cliente nao precisa enviar)
ALTER TABLE public.audit_logs ALTER COLUMN company_id SET DEFAULT public.current_user_company_id();

CREATE OR REPLACE FUNCTION public.owner_list_companies()
RETURNS TABLE (id UUID, nome_fantasia TEXT, razao_social TEXT, cnpj TEXT, is_home BOOLEAN) AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND is_platform_owner) THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma.' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.nome_fantasia::text, c.razao_social::text, c.cnpj::text,
               c.id = (SELECT p.company_id FROM public.profiles p WHERE p.id = auth.uid())
        FROM public.companies c
        ORDER BY c.nome_fantasia;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.owner_set_active_company(p_company_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT;
    v_home UUID;
    v_owner BOOLEAN;
    v_nome TEXT;
BEGIN
    SELECT email, company_id, is_platform_owner INTO v_email, v_home, v_owner
    FROM public.profiles WHERE id = v_uid;
    IF v_owner IS NOT TRUE THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma pode trocar de empresa.' USING ERRCODE = '42501';
    END IF;

    IF p_company_id IS NULL OR p_company_id = v_home THEN
        DELETE FROM public.platform_owner_context WHERE user_id = v_uid;
        RETURN jsonb_build_object('company_id', v_home);
    END IF;

    SELECT nome_fantasia INTO v_nome FROM public.companies WHERE id = p_company_id;
    IF v_nome IS NULL THEN
        RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.platform_owner_context (user_id, company_id) VALUES (v_uid, p_company_id)
    ON CONFLICT (user_id) DO UPDATE SET company_id = EXCLUDED.company_id, updated_at = NOW();

    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details)
    VALUES (p_company_id, v_uid, v_email, 'LOGIN', 'Acesso do dono da plataforma',
            'O dono da plataforma passou a atuar nesta empresa.');

    RETURN jsonb_build_object('company_id', p_company_id, 'nome_fantasia', v_nome);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.owner_list_companies() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.owner_set_active_company(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owner_list_companies() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_set_active_company(UUID) TO authenticated;

-- BLINDAGEM de privilegios em profiles
CREATE OR REPLACE FUNCTION public.guard_profile_privileges()
RETURNS TRIGGER AS $$
DECLARE
    v_is_owner BOOLEAN;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN NEW;  -- SQL Editor / service role
    END IF;

    SELECT COALESCE(is_platform_owner, FALSE) INTO v_is_owner FROM public.profiles WHERE id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        IF NEW.is_platform_owner THEN
            RAISE EXCEPTION 'Nao e permitido criar dono de plataforma pela aplicacao.' USING ERRCODE = '42501';
        END IF;
        IF NEW.role = 'RH_ADMIN' AND NOT (public.is_admin_rh() OR v_is_owner) THEN
            RAISE EXCEPTION 'Apenas RH_ADMIN pode criar outro RH_ADMIN.' USING ERRCODE = '42501';
        END IF;
    ELSE
        IF NEW.is_platform_owner IS DISTINCT FROM OLD.is_platform_owner THEN
            RAISE EXCEPTION 'Nao e permitido alterar dono de plataforma pela aplicacao.' USING ERRCODE = '42501';
        END IF;
        IF NEW.company_id IS DISTINCT FROM OLD.company_id THEN
            RAISE EXCEPTION 'Nao e permitido mover perfil entre empresas.' USING ERRCODE = '42501';
        END IF;
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            IF NOT (public.is_admin_rh() OR v_is_owner) THEN
                RAISE EXCEPTION 'Apenas RH_ADMIN pode alterar papeis.' USING ERRCODE = '42501';
            END IF;
            IF NEW.id = auth.uid() THEN
                RAISE EXCEPTION 'Voce nao pode alterar o proprio papel.' USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_guard_profile_privileges ON public.profiles;
CREATE TRIGGER trg_guard_profile_privileges BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileges();

-- Marcacao de eventos do dono da plataforma (ver 20260918000005_owner_session_audit.sql)
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS is_platform_support BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION public.audit_mark_owner_session()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM public.platform_owner_context c
          JOIN public.profiles p ON p.id = c.user_id
         WHERE c.user_id = NEW.actor_id AND p.is_platform_owner AND c.company_id = NEW.company_id
    ) THEN
        NEW.is_platform_support := TRUE;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_audit_mark_owner_session ON public.audit_logs;
CREATE TRIGGER trg_audit_mark_owner_session BEFORE INSERT ON public.audit_logs
    FOR EACH ROW EXECUTE FUNCTION public.audit_mark_owner_session();

-- Endurecimento de seguranca (ver 20260919000001_security_hardening.sql): privilegios de funcoes
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, TEXT, INT, INT, INT) TO anon;

-- ------------------------------------------------------------------------------
-- Remove TODAS as policies antigas das tabelas abaixo (nomes variam entre
-- migracoes e schema.sql) e recria por papel.
-- ------------------------------------------------------------------------------
DO $$
DECLARE r RECORD;
BEGIN
    FOR r IN
        SELECT policyname, tablename FROM pg_policies
        WHERE schemaname = 'public' AND tablename = ANY (ARRAY[
            'payroll_runs', 'payslips', 'payslip_items', 'esocial_events',
            'benefits_catalog', 'job_openings', 'candidate_applications',
            'time_logs', 'time_adjustments',
            'evaluations', 'pdi_goals', 'trainings', 'training_modules', 'user_trainings'
        ])
    LOOP
        EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
    END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 1.3  Folha e RH
-- ------------------------------------------------------------------------------
CREATE POLICY "payroll_runs_admin_policy" ON public.payroll_runs FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

CREATE POLICY "payslips_select_policy" ON public.payslips FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_admin_rh()));
CREATE POLICY "payslips_write_policy" ON public.payslips FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

CREATE POLICY "payslip_items_select_policy" ON public.payslip_items FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.payslips p
        WHERE p.id = payslip_items.payslip_id
          AND p.company_id = public.current_user_company_id()
          AND (p.user_id = auth.uid() OR public.is_admin_rh())
    ));
CREATE POLICY "payslip_items_write_policy" ON public.payslip_items FOR ALL
    USING (public.is_admin_rh() AND EXISTS (
        SELECT 1 FROM public.payslips p WHERE p.id = payslip_items.payslip_id AND p.company_id = public.current_user_company_id()))
    WITH CHECK (public.is_admin_rh() AND EXISTS (
        SELECT 1 FROM public.payslips p WHERE p.id = payslip_items.payslip_id AND p.company_id = public.current_user_company_id()));

CREATE POLICY "esocial_events_admin_policy" ON public.esocial_events FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

CREATE POLICY "benefits_catalog_select_policy" ON public.benefits_catalog FOR SELECT
    USING (company_id = public.current_user_company_id());
CREATE POLICY "benefits_catalog_write_policy" ON public.benefits_catalog FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "job_openings_select_policy" ON public.job_openings FOR SELECT
    USING (company_id = public.current_user_company_id());
CREATE POLICY "job_openings_write_policy" ON public.job_openings FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "candidate_applications_select_policy" ON public.candidate_applications FOR SELECT
    USING (company_id = public.current_user_company_id() AND (
        public.is_manager_or_admin()
        OR lower(candidate_email) = lower((SELECT email FROM public.profiles WHERE id = auth.uid()))
    ));
CREATE POLICY "candidate_applications_insert_policy" ON public.candidate_applications FOR INSERT
    WITH CHECK (company_id = public.current_user_company_id());
CREATE POLICY "candidate_applications_update_policy" ON public.candidate_applications FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "candidate_applications_delete_policy" ON public.candidate_applications FOR DELETE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

-- ------------------------------------------------------------------------------
-- 1.4  Ponto
-- ------------------------------------------------------------------------------
CREATE POLICY "time_logs_select_policy" ON public.time_logs FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));
-- Sem policy de escrita: batidas entram so por register_and_sign_time_punch (DEFINER)
-- e por apply_time_adjustment (abaixo). Trilha imutavel tambem para o cliente.
REVOKE INSERT, UPDATE, DELETE ON public.time_logs FROM authenticated, anon;

CREATE POLICY "time_adjustments_select_policy" ON public.time_adjustments FOR SELECT
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "time_adjustments_insert_policy" ON public.time_adjustments FOR INSERT
    WITH CHECK (
        company_id = public.current_user_company_id()
        AND (
            (user_id = auth.uid() AND status = 'PENDING')
            OR (public.is_manager_or_admin() AND user_id <> auth.uid())
        )
    );
-- Aprovar/rejeitar: gestor/RH, nunca o proprio pedido
CREATE POLICY "time_adjustments_review_policy" ON public.time_adjustments FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin() AND user_id <> auth.uid())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin() AND user_id <> auth.uid());

-- Tratamento aprovado por gestor/RH gera uma batida corrigida (antes: INSERT direto em time_logs)
CREATE OR REPLACE FUNCTION public.apply_time_adjustment(
    p_user_id UUID,
    p_timestamp TIMESTAMPTZ,
    p_type time_log_type_enum,
    p_device_info TEXT
)
RETURNS UUID AS $$
DECLARE
    v_company UUID;
    v_id UUID;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_manager_or_admin() THEN
        RAISE EXCEPTION 'Apenas gestor ou RH pode tratar batidas.' USING ERRCODE = '42501';
    END IF;
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Voce nao pode tratar a propria batida.' USING ERRCODE = '42501';
    END IF;

    SELECT company_id INTO v_company FROM public.profiles WHERE id = p_user_id;
    IF v_company IS NULL OR v_company <> public.current_user_company_id() THEN
        RAISE EXCEPTION 'Colaborador nao pertence a sua empresa.' USING ERRCODE = '42501';
    END IF;

    -- previous_hash/signature_hash sao preenchidos pelo trigger fn_enforce_time_log_integrity
    INSERT INTO public.time_logs (company_id, user_id, timestamp, type, device_info)
    VALUES (v_company, p_user_id, p_timestamp, p_type, p_device_info)
    RETURNING id INTO v_id;

    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions; -- extensions: digest() (pgcrypto) usado pelo trigger de ponto
REVOKE ALL ON FUNCTION public.apply_time_adjustment(UUID, TIMESTAMPTZ, time_log_type_enum, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_time_adjustment(UUID, TIMESTAMPTZ, time_log_type_enum, TEXT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 1.11  Avaliacao, PDI e treinamentos
-- ------------------------------------------------------------------------------
CREATE POLICY "evaluations_select_policy" ON public.evaluations FOR SELECT
    USING (company_id = public.current_user_company_id()
           AND (evaluated_id = auth.uid() OR evaluator_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "evaluations_insert_policy" ON public.evaluations FOR INSERT
    WITH CHECK (company_id = public.current_user_company_id()
                AND (evaluator_id = auth.uid() OR public.is_manager_or_admin()));
CREATE POLICY "evaluations_admin_policy" ON public.evaluations FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());
CREATE POLICY "evaluations_delete_policy" ON public.evaluations FOR DELETE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "pdi_goals_owner_or_manager_policy" ON public.pdi_goals FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

CREATE POLICY "trainings_select_policy" ON public.trainings FOR SELECT
    USING (company_id = public.current_user_company_id());
CREATE POLICY "trainings_write_policy" ON public.trainings FOR ALL
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

CREATE POLICY "training_modules_select_policy" ON public.training_modules FOR SELECT
    USING (training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id()));
CREATE POLICY "training_modules_write_policy" ON public.training_modules FOR ALL
    USING (public.is_manager_or_admin()
           AND training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id()))
    WITH CHECK (public.is_manager_or_admin()
           AND training_id IN (SELECT id FROM public.trainings WHERE company_id = public.current_user_company_id()));

CREATE POLICY "user_trainings_owner_or_manager_policy" ON public.user_trainings FOR ALL
    USING (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()))
    WITH CHECK (company_id = public.current_user_company_id() AND (user_id = auth.uid() OR public.is_manager_or_admin()));

-- ------------------------------------------------------------------------------
-- 1.6  Storage: dono do arquivo (pasta {empresa}/{usuario}/...) ou gestor/RH
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "hr_documents_tenant_select" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_tenant_insert" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_tenant_delete" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_owner_or_admin_select" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_owner_or_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "hr_documents_owner_or_admin_delete" ON storage.objects;

CREATE POLICY "hr_documents_owner_or_admin_select" ON storage.objects FOR SELECT
    USING (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
        AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
    );
CREATE POLICY "hr_documents_owner_or_admin_insert" ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
        AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
    );
CREATE POLICY "hr_documents_owner_or_admin_delete" ON storage.objects FOR DELETE
    USING (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
        AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
    );

-- ------------------------------------------------------------------------------
-- 2.1  Auditoria a prova de forja
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.log_audit_event(
    p_action_type TEXT,
    p_target_resource TEXT,
    p_details TEXT DEFAULT NULL,
    p_device_info TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501';
    END IF;
    IF p_action_type NOT IN ('INSERT', 'UPDATE', 'DELETE', 'EXPORT', 'LOGIN', 'VIEW') THEN
        RAISE EXCEPTION 'Tipo de acao invalido.' USING ERRCODE = '22023';
    END IF;

    SELECT email INTO v_email FROM public.profiles WHERE id = v_uid;

    -- ator e empresa vem do servidor, nunca do cliente
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details, device_info)
    VALUES (public.current_user_company_id(), v_uid, COALESCE(v_email, 'desconhecido'),
            p_action_type, left(p_target_resource, 255), p_details, left(p_device_info, 500));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.log_audit_event(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_audit_event(TEXT, TEXT, TEXT, TEXT) TO authenticated;

DROP POLICY IF EXISTS "audit_logs_insert_policy" ON public.audit_logs;
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.audit_logs_immutable()
RETURNS TRIGGER AS $$
BEGIN
    IF auth.uid() IS NOT NULL THEN
        RAISE EXCEPTION 'A trilha de auditoria e imutavel.' USING ERRCODE = '42501';
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable BEFORE UPDATE OR DELETE ON public.audit_logs
    FOR EACH ROW EXECUTE FUNCTION public.audit_logs_immutable();

-- Colunas sensiveis de profiles + PIN em user_pins (ver 20260919000002_profile_sensitive_columns.sql)
-- 1) PIN ------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_pins (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    pin_hash TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.user_pins ENABLE ROW LEVEL SECURITY;  -- sem policies
REVOKE ALL ON public.user_pins FROM anon, authenticated;

INSERT INTO public.user_pins (user_id, pin_hash)
SELECT id, pin_hash FROM public.profiles WHERE pin_hash IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.register_and_sign_time_punch(
    p_type time_log_type_enum,
    p_pin TEXT,
    p_latitude NUMERIC DEFAULT 0,
    p_longitude NUMERIC DEFAULT 0,
    p_device_info TEXT DEFAULT 'WEB_BROWSER'
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_company_id UUID;
    v_stored_pin_hash TEXT;
    v_new_id UUID;
    v_timestamp TIMESTAMPTZ;
    v_previous_hash TEXT;
    v_raw_payload TEXT;
    v_signature_hash TEXT;
    v_inserted_record RECORD;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado. Operação negada (Portaria 671).'
            USING ERRCODE = '42501';
    END IF;

    IF p_pin IS NULL OR length(p_pin) != 4 OR p_pin !~ '^[0-9]{4}$' THEN
        RAISE EXCEPTION 'PIN inválido: são exigidos exatamente 4 dígitos numéricos.'
            USING ERRCODE = '22023';
    END IF;

    SELECT company_id INTO v_company_id FROM public.profiles WHERE id = v_user_id;
    IF v_company_id IS NULL THEN
        RAISE EXCEPTION 'Perfil do colaborador ou empresa não encontrada.'
            USING ERRCODE = 'P0002';
    END IF;

    SELECT pin_hash INTO v_stored_pin_hash FROM public.user_pins WHERE user_id = v_user_id;

    -- Confiança no primeiro uso: a primeira batida cadastra o PIN, as seguintes exigem o mesmo.
    IF v_stored_pin_hash IS NULL THEN
        INSERT INTO public.user_pins (user_id, pin_hash)
        VALUES (v_user_id, crypt(p_pin, gen_salt('bf')));
    ELSIF crypt(p_pin, v_stored_pin_hash) != v_stored_pin_hash THEN
        RAISE EXCEPTION 'PIN incorreto.' USING ERRCODE = '28P01';
    END IF;

    v_new_id := gen_random_uuid();
    v_timestamp := NOW();

    SELECT signature_hash INTO v_previous_hash
    FROM public.time_logs
    WHERE user_id = v_user_id
    ORDER BY timestamp DESC, created_at DESC
    LIMIT 1;

    IF v_previous_hash IS NULL OR v_previous_hash = '' THEN
        v_previous_hash := 'GENESIS_BLOCK_2026';
    END IF;

    v_raw_payload := v_new_id::text || '|' ||
                     v_user_id::text || '|' ||
                     p_type::text || '|' ||
                     to_char(v_timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' ||
                     COALESCE(p_latitude, 0)::text || '|' ||
                     COALESCE(p_longitude, 0)::text || '|' ||
                     COALESCE(p_device_info, 'DEV_DEFAULT') || '|' ||
                     v_previous_hash;

    v_signature_hash := encode(digest(v_raw_payload, 'sha256'), 'hex');

    INSERT INTO public.time_logs (
        id, company_id, user_id, timestamp, type, latitude, longitude,
        device_info, previous_hash, signature_hash, created_at
    ) VALUES (
        v_new_id, v_company_id, v_user_id, v_timestamp, p_type, p_latitude, p_longitude,
        p_device_info, v_previous_hash, v_signature_hash, v_timestamp
    )
    RETURNING * INTO v_inserted_record;

    RETURN jsonb_build_object(
        'id', v_inserted_record.id,
        'company_id', v_inserted_record.company_id,
        'user_id', v_inserted_record.user_id,
        'timestamp', v_inserted_record.timestamp,
        'type', v_inserted_record.type,
        'latitude', v_inserted_record.latitude,
        'longitude', v_inserted_record.longitude,
        'device_info', v_inserted_record.device_info,
        'previous_hash', v_inserted_record.previous_hash,
        'signature_hash', v_inserted_record.signature_hash,
        'alg', 'SHA-256-SERVER',
        'created_at', v_inserted_record.created_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) TO authenticated;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS pin_hash;

-- 2) Colunas sensiveis: sem SELECT direto na tabela base ---------------------------
REVOKE SELECT ON public.profiles FROM anon, authenticated;
DO $$
DECLARE cols TEXT;
BEGIN
    SELECT string_agg(quote_ident(column_name), ', ') INTO cols
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles'
      AND column_name NOT IN ('cpf', 'birth_date', 'rg_number', 'mother_name', 'base_salary', 'dependents_count');
    EXECUTE format('GRANT SELECT (%s) ON public.profiles TO authenticated', cols);
END $$;

-- 3) View com mascara por linha -----------------------------------------------------
-- Roda com os privilegios do dono (ignora RLS da base), por isso o filtro de empresa
-- e a mascara estao escritos aqui.
DROP VIEW IF EXISTS public.profiles_detail;
CREATE VIEW public.profiles_detail WITH (security_barrier = true) AS
SELECT
    p.id, p.company_id, p.full_name, p.email, p.role, p.cargo, p.departamento,
    p.gestor_id, p.data_admissao, p.is_platform_owner, p.is_active, p.created_at, p.updated_at,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.cpf END AS cpf,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.birth_date END AS birth_date,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.rg_number END AS rg_number,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.mother_name END AS mother_name,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.base_salary END AS base_salary,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.dependents_count END AS dependents_count
FROM public.profiles p
WHERE p.company_id = public.current_user_company_id() OR p.id = auth.uid();

REVOKE ALL ON public.profiles_detail FROM PUBLIC, anon;
GRANT SELECT ON public.profiles_detail TO authenticated;

-- Salario so para RH (ver 20260919000003_salary_rh_only.sql)
CREATE OR REPLACE VIEW public.profiles_detail WITH (security_barrier = true) AS
SELECT
    p.id, p.company_id, p.full_name, p.email, p.role, p.cargo, p.departamento,
    p.gestor_id, p.data_admissao, p.is_platform_owner, p.is_active, p.created_at, p.updated_at,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.cpf END AS cpf,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.birth_date END AS birth_date,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.rg_number END AS rg_number,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.mother_name END AS mother_name,
    CASE WHEN p.id = auth.uid() OR public.is_admin_rh() THEN p.base_salary END AS base_salary,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.dependents_count END AS dependents_count
FROM public.profiles p
WHERE p.company_id = public.current_user_company_id() OR p.id = auth.uid();

-- Tratamento de ponto por marcacao, sem batida retroativa (ver 20260919000004_time_adjustment_slots.sql)
ALTER TABLE public.time_adjustments
    ADD COLUMN IF NOT EXISTS slot VARCHAR(12)
    CHECK (slot IN ('ENTRADA_1', 'SAIDA_1', 'ENTRADA_2', 'SAIDA_2', 'OUTRA'));

-- Ajustes antigos guardavam a marcacao apenas no inicio da justificativa: "[Entrada 1 (...)]: ..."
UPDATE public.time_adjustments SET slot = CASE
    WHEN justificativa LIKE '[Entrada 1%' THEN 'ENTRADA_1'
    WHEN justificativa LIKE '[Saída 1%'   THEN 'SAIDA_1'
    WHEN justificativa LIKE '[Entrada 2%' THEN 'ENTRADA_2'
    WHEN justificativa LIKE '[Saída 2%'   THEN 'SAIDA_2'
    WHEN justificativa LIKE '[Outra%'     THEN 'OUTRA'
END
WHERE slot IS NULL;

-- Nao ha mais batida retroativa
DROP FUNCTION IF EXISTS public.apply_time_adjustment(UUID, TIMESTAMPTZ, time_log_type_enum, TEXT);

-- Policies: colaborador solicita; gestao/RH/dono ajustam e aprovam sem aceite
DROP POLICY IF EXISTS "time_adjustments_insert_policy" ON public.time_adjustments;
DROP POLICY IF EXISTS "time_adjustments_review_policy" ON public.time_adjustments;

CREATE POLICY "time_adjustments_insert_policy" ON public.time_adjustments FOR INSERT
    WITH CHECK (
        company_id = public.current_user_company_id()
        AND (
            (user_id = auth.uid() AND status = 'PENDING')
            OR public.is_manager_or_admin()
        )
    );

CREATE POLICY "time_adjustments_review_policy" ON public.time_adjustments FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_manager_or_admin())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_manager_or_admin());

-- MFA obrigatorio para RH_ADMIN/dono (ver 20260919000005_mfa_enforcement.sql)
CREATE OR REPLACE FUNCTION public.mfa_satisfied()
RETURNS BOOLEAN AS $$
    SELECT COALESCE(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'RH_ADMIN'
    ) AND public.mfa_satisfied();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND (role = 'GESTOR' OR (role = 'RH_ADMIN' AND public.mfa_satisfied()))
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- A "empresa ativa" do dono so vale com MFA confirmado
CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner AND public.mfa_satisfied()),
        (SELECT company_id FROM public.profiles WHERE id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Funcoes do dono da plataforma
CREATE OR REPLACE FUNCTION public.owner_list_companies()
RETURNS TABLE (id UUID, nome_fantasia TEXT, razao_social TEXT, cnpj TEXT, is_home BOOLEAN) AS $$
BEGIN
    IF NOT public.mfa_satisfied() OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND is_platform_owner) THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA confirmado).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.nome_fantasia::text, c.razao_social::text, c.cnpj::text,
               c.id = (SELECT p.company_id FROM public.profiles p WHERE p.id = auth.uid())
        FROM public.companies c
        ORDER BY c.nome_fantasia;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.owner_set_active_company(p_company_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT;
    v_home UUID;
    v_owner BOOLEAN;
    v_nome TEXT;
BEGIN
    IF NOT public.mfa_satisfied() THEN
        RAISE EXCEPTION 'Confirme o segundo fator (MFA) para trocar de empresa.' USING ERRCODE = '42501';
    END IF;

    SELECT email, company_id, is_platform_owner INTO v_email, v_home, v_owner
    FROM public.profiles WHERE id = v_uid;
    IF v_owner IS NOT TRUE THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma pode trocar de empresa.' USING ERRCODE = '42501';
    END IF;

    IF p_company_id IS NULL OR p_company_id = v_home THEN
        DELETE FROM public.platform_owner_context WHERE user_id = v_uid;
        RETURN jsonb_build_object('company_id', v_home);
    END IF;

    SELECT nome_fantasia INTO v_nome FROM public.companies WHERE id = p_company_id;
    IF v_nome IS NULL THEN
        RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.platform_owner_context (user_id, company_id) VALUES (v_uid, p_company_id)
    ON CONFLICT (user_id) DO UPDATE SET company_id = EXCLUDED.company_id, updated_at = NOW();

    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details)
    VALUES (p_company_id, v_uid, v_email, 'LOGIN', 'Acesso do dono da plataforma',
            'O dono da plataforma passou a atuar nesta empresa.');

    RETURN jsonb_build_object('company_id', p_company_id, 'nome_fantasia', v_nome);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.provision_client_company(
    p_admin_email TEXT,
    p_razao_social VARCHAR(255),
    p_nome_fantasia VARCHAR(255),
    p_cnpj VARCHAR(18),
    p_admin_full_name VARCHAR(255),
    p_admin_cargo VARCHAR(100) DEFAULT 'Administrador de RH'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller_is_owner BOOLEAN;
    v_target_user_id UUID;
    v_new_company_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT is_platform_owner INTO v_caller_is_owner
    FROM public.profiles
    WHERE id = auth.uid();

    IF NOT public.mfa_satisfied() THEN
        RAISE EXCEPTION 'Confirme o segundo fator (MFA) para provisionar empresas.' USING ERRCODE = '42501';
    END IF;

    IF v_caller_is_owner IS NOT TRUE THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma pode provisionar novas empresas.' USING ERRCODE = '42501';
    END IF;

    SELECT id INTO v_target_user_id FROM auth.users WHERE email = p_admin_email;

    IF v_target_user_id IS NULL THEN
        RAISE EXCEPTION 'Nenhuma conta de autenticação encontrada para o e-mail %. Crie o usuário primeiro em Supabase > Authentication > Add User.', p_admin_email
            USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_target_user_id) THEN
        RAISE EXCEPTION 'Este usuário já possui um perfil e uma empresa associada.' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.companies (razao_social, nome_fantasia, cnpj)
    VALUES (p_razao_social, p_nome_fantasia, p_cnpj)
    RETURNING id INTO v_new_company_id;

    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento)
    VALUES (v_target_user_id, v_new_company_id, p_admin_full_name, p_admin_email, 'RH_ADMIN', p_admin_cargo, 'Recursos Humanos');

    RETURN jsonb_build_object(
        'company_id', v_new_company_id,
        'admin_user_id', v_target_user_id,
        'nome_fantasia', p_nome_fantasia
    );
END;
$$;

-- LGPD operacional: solicitacoes, exportacao e eliminacao (ver 20260919000006_lgpd_rights.sql)
CREATE TABLE IF NOT EXISTS public.data_subject_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL DEFAULT public.current_user_company_id() REFERENCES public.companies(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    requested_by UUID NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE RESTRICT,
    request_type VARCHAR(30) NOT NULL CHECK (request_type IN
        ('ACESSO', 'CORRECAO', 'ELIMINACAO', 'PORTABILIDADE', 'INFORMACAO', 'REVOGACAO_CONSENTIMENTO', 'OUTRO')),
    details TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA', 'EM_ANALISE', 'ATENDIDA', 'RECUSADA')),
    due_date DATE NOT NULL DEFAULT (CURRENT_DATE + 15),
    resolution TEXT,
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_dsr_company_status ON public.data_subject_requests(company_id, status, due_date);

ALTER TABLE public.data_subject_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "dsr_select_policy" ON public.data_subject_requests;
DROP POLICY IF EXISTS "dsr_insert_policy" ON public.data_subject_requests;
DROP POLICY IF EXISTS "dsr_update_policy" ON public.data_subject_requests;

CREATE POLICY "dsr_select_policy" ON public.data_subject_requests FOR SELECT
    USING (company_id = public.current_user_company_id() AND (subject_id = auth.uid() OR public.is_admin_rh()));
-- Titular abre a propria solicitacao; RH_ADMIN pode registrar em nome de qualquer titular da empresa
CREATE POLICY "dsr_insert_policy" ON public.data_subject_requests FOR INSERT
    WITH CHECK (
        company_id = public.current_user_company_id()
        AND requested_by = auth.uid()
        AND status = 'ABERTA'
        AND (subject_id = auth.uid() OR public.is_admin_rh())
    );
CREATE POLICY "dsr_update_policy" ON public.data_subject_requests FOR UPDATE
    USING (company_id = public.current_user_company_id() AND public.is_admin_rh())
    WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin_rh());

DROP TRIGGER IF EXISTS trg_audit_data_subject_requests ON public.data_subject_requests;
CREATE TRIGGER trg_audit_data_subject_requests AFTER INSERT OR UPDATE OR DELETE ON public.data_subject_requests
    FOR EACH ROW EXECUTE FUNCTION public.log_audit_change();

-- ------------------------------------------------------------------------------
-- Exportacao (acesso / portabilidade)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.export_personal_data(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_profile public.profiles%ROWTYPE;
    v_result JSONB;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
    IF v_profile.id IS NULL THEN
        RAISE EXCEPTION 'Titular nao encontrado.' USING ERRCODE = 'P0002';
    END IF;

    IF NOT (
        p_user_id = auth.uid()
        OR (public.is_admin_rh() AND v_profile.company_id = public.current_user_company_id())
    ) THEN
        RAISE EXCEPTION 'Voce so pode exportar os seus proprios dados.' USING ERRCODE = '42501';
    END IF;

    v_result := jsonb_build_object(
        'exportado_em', NOW(),
        'observacao', 'Dados pessoais tratados pela empresa. Anotacoes internas de gestao nao integram esta exportacao.',
        'cadastro', to_jsonb(v_profile),
        'documentos', COALESCE((SELECT jsonb_agg(to_jsonb(d)) FROM public.documents d WHERE d.user_id = p_user_id), '[]'::jsonb),
        'avaliacoes_recebidas', COALESCE((SELECT jsonb_agg(to_jsonb(e)) FROM public.evaluations e WHERE e.evaluated_id = p_user_id), '[]'::jsonb),
        'metas_pdi', COALESCE((SELECT jsonb_agg(to_jsonb(g)) FROM public.pdi_goals g WHERE g.user_id = p_user_id), '[]'::jsonb),
        'ferias', COALESCE((SELECT jsonb_agg(to_jsonb(v)) FROM public.vacation_requests v WHERE v.user_id = p_user_id), '[]'::jsonb),
        'beneficios', COALESCE((SELECT jsonb_agg(to_jsonb(b)) FROM public.employee_benefits b WHERE b.user_id = p_user_id), '[]'::jsonb),
        'treinamentos', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM public.user_trainings t WHERE t.user_id = p_user_id), '[]'::jsonb),
        'registros_de_ponto', COALESCE((SELECT jsonb_agg(to_jsonb(l) ORDER BY l.timestamp) FROM public.time_logs l WHERE l.user_id = p_user_id), '[]'::jsonb),
        'tratamentos_de_ponto', COALESCE((SELECT jsonb_agg(to_jsonb(a)) FROM public.time_adjustments a WHERE a.user_id = p_user_id), '[]'::jsonb),
        'holerites', COALESCE((
            SELECT jsonb_agg(to_jsonb(s) || jsonb_build_object('itens',
                COALESCE((SELECT jsonb_agg(to_jsonb(i)) FROM public.payslip_items i WHERE i.payslip_id = s.id), '[]'::jsonb)))
            FROM public.payslips s WHERE s.user_id = p_user_id), '[]'::jsonb),
        'dispositivos_confiaveis', COALESCE((
            SELECT jsonb_agg(jsonb_build_object('nome', x.device_name, 'navegador', x.user_agent,
                                                'cadastrado_em', x.registered_at, 'ultimo_uso', x.last_used_at))
            FROM public.user_trusted_devices x WHERE x.user_id = p_user_id), '[]'::jsonb),
        'candidaturas', COALESCE((
            SELECT jsonb_agg(to_jsonb(c)) FROM public.candidate_applications c
            WHERE lower(c.candidate_email) = lower(v_profile.email)), '[]'::jsonb)
    );

    PERFORM public.log_audit_event(
        'EXPORT',
        'Exportacao de dados pessoais de ' || v_profile.full_name,
        CASE WHEN p_user_id = auth.uid() THEN 'Titular exportou os proprios dados (LGPD Art. 18).'
             ELSE 'RH exportou os dados do titular (LGPD Art. 18).' END
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.export_personal_data(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.export_personal_data(UUID) TO authenticated;

-- ------------------------------------------------------------------------------
-- Eliminacao dos dados opcionais de ex-colaborador (perfil inativo)
-- Os ARQUIVOS no Storage sao removidos pela aplicacao ANTES desta chamada.
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.erase_employee_optional_data(p_user_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_profile public.profiles%ROWTYPE;
    n_docs INT; n_eval INT; n_pdi INT; n_ben INT; n_train INT; n_dev INT; n_fb INT; n_pin INT;
BEGIN
    IF auth.uid() IS NULL OR NOT public.is_admin_rh() THEN
        RAISE EXCEPTION 'Apenas RH_ADMIN (com MFA) pode eliminar dados de titulares.' USING ERRCODE = '42501';
    END IF;
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Voce nao pode eliminar os proprios dados por aqui.' USING ERRCODE = '42501';
    END IF;

    SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
    IF v_profile.id IS NULL OR v_profile.company_id <> public.current_user_company_id() THEN
        RAISE EXCEPTION 'Titular nao encontrado na sua empresa.' USING ERRCODE = 'P0002';
    END IF;
    IF v_profile.is_active THEN
        RAISE EXCEPTION 'A eliminacao so vale para colaborador desligado (perfil inativo).' USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.documents WHERE user_id = p_user_id;              GET DIAGNOSTICS n_docs = ROW_COUNT;
    DELETE FROM public.evaluations WHERE evaluated_id = p_user_id;       GET DIAGNOSTICS n_eval = ROW_COUNT;
    DELETE FROM public.pdi_goals WHERE user_id = p_user_id;              GET DIAGNOSTICS n_pdi = ROW_COUNT;
    DELETE FROM public.employee_benefits WHERE user_id = p_user_id;      GET DIAGNOSTICS n_ben = ROW_COUNT;
    DELETE FROM public.user_trainings WHERE user_id = p_user_id;         GET DIAGNOSTICS n_train = ROW_COUNT;
    DELETE FROM public.user_trusted_devices WHERE user_id = p_user_id;   GET DIAGNOSTICS n_dev = ROW_COUNT;
    DELETE FROM public.employee_feedbacks WHERE employee_id = p_user_id; GET DIAGNOSTICS n_fb = ROW_COUNT;
    DELETE FROM public.user_pins WHERE user_id = p_user_id;              GET DIAGNOSTICS n_pin = ROW_COUNT;

    UPDATE public.profiles SET mother_name = NULL, rg_number = NULL WHERE id = p_user_id;

    PERFORM public.log_audit_event(
        'DELETE',
        'Eliminacao de dados opcionais de ' || v_profile.full_name,
        'Documentos: ' || n_docs || ', avaliacoes: ' || n_eval || ', PDI: ' || n_pdi || ', beneficios: ' || n_ben
            || ', treinamentos: ' || n_train || ', dispositivos: ' || n_dev || ', feedbacks: ' || n_fb
            || '. Cadastro basico, ponto, folha e ferias mantidos por obrigacao legal.'
    );

    RETURN jsonb_build_object('documentos', n_docs, 'avaliacoes', n_eval, 'pdi', n_pdi, 'beneficios', n_ben,
                              'treinamentos', n_train, 'dispositivos', n_dev, 'feedbacks', n_fb, 'pin', n_pin);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.erase_employee_optional_data(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.erase_employee_optional_data(UUID) TO authenticated;

-- Migracoes anteriores ja espelhadas nos blocos acima (registro para scripts/check-schema-mirror.mjs):
--   20260916000001_profiles_insert_update_policy.sql
--   20260917000001_climate_surveys_insert_policy.sql
--   20260917000002_company_policy_columns.sql
--   20260917000003_real_pin_verification.sql

-- Indices e agregacao de presenca no banco (ver 20260919000007_indexes_and_attendance_summary.sql)
CREATE INDEX IF NOT EXISTS idx_time_logs_user_ts ON public.time_logs(user_id, timestamp DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_time_adjustments_user_date ON public.time_adjustments(user_id, target_date);
CREATE INDEX IF NOT EXISTS idx_evaluations_evaluated ON public.evaluations(evaluated_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_evaluations_company ON public.evaluations(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pdi_goals_user ON public.pdi_goals(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_user ON public.vacation_requests(user_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_vacation_requests_company_status ON public.vacation_requests(company_id, status);
CREATE INDEX IF NOT EXISTS idx_payslips_user ON public.payslips(user_id, reference_year DESC, reference_month DESC);
CREATE INDEX IF NOT EXISTS idx_payslip_items_payslip ON public.payslip_items(payslip_id);
CREATE INDEX IF NOT EXISTS idx_documents_user ON public.documents(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_employee_benefits_company ON public.employee_benefits(company_id, status);
CREATE INDEX IF NOT EXISTS idx_candidate_applications_company ON public.candidate_applications(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_candidate_applications_email ON public.candidate_applications(lower(candidate_email));
CREATE INDEX IF NOT EXISTS idx_data_subject_requests_subject ON public.data_subject_requests(subject_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON public.profiles(company_id, is_active) WHERE is_platform_owner = FALSE;

CREATE OR REPLACE FUNCTION public.attendance_summary(p_start TIMESTAMPTZ, p_end TIMESTAMPTZ)
RETURNS JSONB
LANGUAGE sql
STABLE
SET search_path = public
AS $$
    WITH logs AS (
        SELECT l.user_id, l.type, l.timestamp
        FROM public.time_logs l
        JOIN public.profiles p ON p.id = l.user_id AND p.is_active AND NOT p.is_platform_owner
        WHERE l.timestamp >= p_start AND l.timestamp < p_end
    ),
    days AS (
        SELECT user_id,
               min(timestamp) FILTER (WHERE type = 'ENTRADA') AS entrada,
               max(timestamp) FILTER (WHERE type = 'SAIDA') AS saida
        FROM logs
        GROUP BY user_id, (timestamp AT TIME ZONE 'UTC')::date
    ),
    weekdays AS (
        SELECT extract(dow FROM timestamp AT TIME ZONE 'UTC')::int AS dow,
               count(*) AS punches,
               count(DISTINCT user_id) AS users
        FROM logs
        GROUP BY 1
    )
    SELECT jsonb_build_object(
        'total_punches', (SELECT count(*) FROM logs),
        'unique_users', (SELECT count(DISTINCT user_id) FROM logs),
        'registered_hours', COALESCE((
            SELECT sum(extract(epoch FROM (saida - entrada)) / 3600.0)
            FROM days WHERE entrada IS NOT NULL AND saida IS NOT NULL AND saida > entrada), 0),
        'weekday', COALESCE((
            SELECT jsonb_agg(jsonb_build_object('dow', dow, 'punches', punches, 'users', users)) FROM weekdays), '[]'::jsonb)
    );
$$;
REVOKE ALL ON FUNCTION public.attendance_summary(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.attendance_summary(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;

-- Cobranca e planos - fase 1 (ver 20260919000008_billing_foundation.sql)
CREATE TABLE IF NOT EXISTS public.billing_settings (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
    is_configured BOOLEAN NOT NULL DEFAULT FALSE,
    currency TEXT NOT NULL DEFAULT 'BRL',
    min_price_cents INTEGER NOT NULL DEFAULT 19900 CHECK (min_price_cents >= 0),
    min_included_employees INTEGER NOT NULL DEFAULT 15 CHECK (min_included_employees >= 0),
    -- faixas acima do minimo: [{"from":16,"to":100,"price_cents":1200},{"from":101,"to":null,"price_cents":900}]
    tiers JSONB NOT NULL DEFAULT '[{"from":16,"to":100,"price_cents":1200},{"from":101,"to":null,"price_cents":900}]'::jsonb,
    trial_days INTEGER NOT NULL DEFAULT 14 CHECK (trial_days >= 0),
    grace_days INTEGER NOT NULL DEFAULT 7 CHECK (grace_days >= 0),
    annual_months_free INTEGER NOT NULL DEFAULT 2 CHECK (annual_months_free BETWEEN 0 AND 11),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL
);
INSERT INTO public.billing_settings (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- Assinatura por empresa
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
    company_id UUID PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'TRIAL' CHECK (status IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELED')),
    is_exempt BOOLEAN NOT NULL DEFAULT FALSE,
    trial_ends_at TIMESTAMPTZ,
    grace_until TIMESTAMPTZ,
    billing_cycle TEXT NOT NULL DEFAULT 'MONTHLY' CHECK (billing_cycle IN ('MONTHLY', 'YEARLY')),
    custom_price_cents INTEGER CHECK (custom_price_cents IS NULL OR custom_price_cents >= 0),
    billing_email TEXT,
    asaas_customer_id TEXT,
    asaas_subscription_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Cobrancas (preenchidas pelo webhook do gateway na Fase 2)
CREATE TABLE IF NOT EXISTS public.billing_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    gateway_payment_id TEXT UNIQUE,
    amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL,
    due_date DATE,
    paid_at TIMESTAMPTZ,
    invoice_url TEXT,
    employees_billed INTEGER,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_billing_invoices_company ON public.billing_invoices(company_id, created_at DESC);

-- Eventos do gateway ja processados (idempotencia). Sem policy: so service_role.
CREATE TABLE IF NOT EXISTS public.billing_webhook_events (
    id TEXT PRIMARY KEY,
    payload JSONB NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.billing_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_webhook_events ENABLE ROW LEVEL SECURITY;

-- dono da plataforma COM MFA
CREATE OR REPLACE FUNCTION public.is_platform_owner_mfa()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_platform_owner) AND public.mfa_satisfied();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

DROP POLICY IF EXISTS "billing_settings_select_policy" ON public.billing_settings;
DROP POLICY IF EXISTS "billing_settings_owner_write_policy" ON public.billing_settings;
CREATE POLICY "billing_settings_select_policy" ON public.billing_settings FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "billing_settings_owner_write_policy" ON public.billing_settings FOR UPDATE
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());

-- A propria empresa le a assinatura mesmo BLOQUEADA (por isso nao usa current_user_company_id())
DROP POLICY IF EXISTS "subscriptions_select_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_owner_write_policy" ON public.subscriptions;
CREATE POLICY "subscriptions_select_policy" ON public.subscriptions FOR SELECT
    USING (company_id = (SELECT company_id FROM public.profiles WHERE id = auth.uid()) OR public.is_platform_owner_mfa());
CREATE POLICY "subscriptions_owner_write_policy" ON public.subscriptions FOR ALL
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());

DROP POLICY IF EXISTS "billing_invoices_select_policy" ON public.billing_invoices;
CREATE POLICY "billing_invoices_select_policy" ON public.billing_invoices FOR SELECT
    USING (
        (company_id = (SELECT company_id FROM public.profiles WHERE id = auth.uid()) AND public.is_admin_rh())
        OR public.is_platform_owner_mfa()
    );

-- auditoria das mudancas de preco/assinatura
CREATE OR REPLACE FUNCTION public.audit_billing_settings()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details)
    SELECT p.company_id, p.id, p.email, 'UPDATE', 'billing_settings', 'Precos/regras de cobranca da plataforma alterados'
    FROM public.profiles p WHERE p.id = auth.uid();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
DROP TRIGGER IF EXISTS trg_audit_billing_settings ON public.billing_settings;
CREATE TRIGGER trg_audit_billing_settings AFTER UPDATE ON public.billing_settings
    FOR EACH ROW EXECUTE FUNCTION public.audit_billing_settings();
DROP TRIGGER IF EXISTS trg_audit_subscriptions ON public.subscriptions;
CREATE TRIGGER trg_audit_subscriptions AFTER INSERT OR UPDATE OR DELETE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.log_audit_change();

-- ------------------------------------------------------------------------------
-- Preco mensal (em centavos) para N colaboradores ativos
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compute_monthly_price_cents(p_employees INTEGER, p_company_id UUID DEFAULT NULL)
RETURNS INTEGER AS $$
DECLARE
    s public.billing_settings%ROWTYPE;
    v_custom INTEGER;
    v_total BIGINT;
BEGIN
    IF p_company_id IS NOT NULL THEN
        SELECT custom_price_cents INTO v_custom FROM public.subscriptions WHERE company_id = p_company_id;
        IF v_custom IS NOT NULL THEN RETURN v_custom; END IF;
    END IF;

    SELECT * INTO s FROM public.billing_settings WHERE id;
    v_total := s.min_price_cents;

    IF p_employees > s.min_included_employees THEN
        SELECT v_total + COALESCE(SUM(
            GREATEST(0, LEAST(p_employees, COALESCE((t->>'to')::int, p_employees)) - (t->>'from')::int + 1)
            * (t->>'price_cents')::bigint), 0)
        INTO v_total
        FROM jsonb_array_elements(s.tiers) t;
    END IF;

    RETURN v_total::int;
END;
$$ LANGUAGE plpgsql STABLE SET search_path = public;  -- INVOKER: a RLS de subscriptions vale

CREATE OR REPLACE FUNCTION public.active_employee_count(p_company_id UUID)
RETURNS INTEGER AS $$
    SELECT count(*)::int FROM public.profiles
    WHERE company_id = p_company_id AND is_active AND NOT is_platform_owner;
$$ LANGUAGE sql STABLE SET search_path = public;  -- INVOKER: a RLS de profiles vale

-- ------------------------------------------------------------------------------
-- Bloqueio
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.company_blocked(p_company_id UUID)
RETURNS BOOLEAN AS $$
    SELECT COALESCE((
        SELECT CASE
            WHEN sub.is_exempt THEN FALSE
            WHEN sub.status = 'ACTIVE' THEN FALSE
            WHEN sub.status = 'TRIAL' THEN sub.trial_ends_at IS NULL OR NOW() > sub.trial_ends_at
            WHEN sub.status = 'PAST_DUE' THEN sub.grace_until IS NULL OR NOW() > sub.grace_until
            ELSE TRUE  -- SUSPENDED / CANCELED
        END
        FROM public.subscriptions sub WHERE sub.company_id = p_company_id
    ), FALSE);  -- empresa sem registro de assinatura nao e bloqueada (legado)
$$ LANGUAGE sql STABLE SET search_path = public;  -- INVOKER: so enxerga a assinatura da propria empresa

-- Versao interna (DEFINER) usada so pela RLS: nao expor a chamadas diretas
CREATE OR REPLACE FUNCTION public.company_blocked_internal(p_company_id UUID)
RETURNS BOOLEAN AS $$
    SELECT COALESCE((
        SELECT CASE
            WHEN sub.is_exempt THEN FALSE
            WHEN sub.status = 'ACTIVE' THEN FALSE
            WHEN sub.status = 'TRIAL' THEN sub.trial_ends_at IS NULL OR NOW() > sub.trial_ends_at
            WHEN sub.status = 'PAST_DUE' THEN sub.grace_until IS NULL OR NOW() > sub.grace_until
            ELSE TRUE
        END
        FROM public.subscriptions sub WHERE sub.company_id = p_company_id
    ), FALSE);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.company_blocked_internal(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner AND public.mfa_satisfied()),
        (SELECT CASE WHEN p.is_platform_owner OR NOT public.company_blocked_internal(p.company_id) THEN p.company_id END
           FROM public.profiles p WHERE p.id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Estado da assinatura da propria empresa (funciona mesmo bloqueada)
CREATE OR REPLACE FUNCTION public.my_subscription_status()
RETURNS JSONB AS $$
DECLARE
    v_company UUID;
    sub public.subscriptions%ROWTYPE;
    v_emp INTEGER;
    v_blocked BOOLEAN;
BEGIN
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RETURN NULL; END IF;

    SELECT * INTO sub FROM public.subscriptions WHERE company_id = v_company;
    IF sub.company_id IS NULL THEN
        RETURN jsonb_build_object('status', 'NONE', 'blocked', FALSE, 'exempt', TRUE);
    END IF;

    v_emp := public.active_employee_count(v_company);
    v_blocked := public.company_blocked_internal(v_company);

    RETURN jsonb_build_object(
        'status', sub.status,
        'exempt', sub.is_exempt,
        'blocked', v_blocked,
        'trial_ends_at', sub.trial_ends_at,
        'grace_until', sub.grace_until,
        'billing_cycle', sub.billing_cycle,
        'employees', v_emp,
        'monthly_price_cents', public.compute_monthly_price_cents(v_emp, v_company)
    );
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Visao geral para o dono da plataforma
-- Estendida em 20260922000001_asaas_billing_phase2.sql (billing_email/asaas_customer_id/asaas_subscription_id)
CREATE OR REPLACE FUNCTION public.owner_billing_overview()
RETURNS TABLE (
    company_id UUID, nome_fantasia TEXT, status TEXT, is_exempt BOOLEAN, blocked BOOLEAN,
    trial_ends_at TIMESTAMPTZ, grace_until TIMESTAMPTZ, billing_cycle TEXT, custom_price_cents INTEGER,
    employees INTEGER, monthly_price_cents INTEGER,
    billing_email TEXT, asaas_customer_id TEXT, asaas_subscription_id TEXT
) AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.nome_fantasia::text, sub.status, sub.is_exempt, public.company_blocked_internal(c.id),
               sub.trial_ends_at, sub.grace_until, sub.billing_cycle, sub.custom_price_cents,
               public.active_employee_count(c.id), public.compute_monthly_price_cents(public.active_employee_count(c.id), c.id),
               sub.billing_email, sub.asaas_customer_id, sub.asaas_subscription_id
        FROM public.companies c
        LEFT JOIN public.subscriptions sub ON sub.company_id = c.id
        ORDER BY c.nome_fantasia;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

-- Toda empresa nova nasce em TESTE GRATIS
CREATE OR REPLACE FUNCTION public.create_trial_subscription()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.subscriptions (company_id, status, trial_ends_at)
    VALUES (NEW.id, 'TRIAL', NOW() + make_interval(days => (SELECT trial_days FROM public.billing_settings WHERE id)))
    ON CONFLICT (company_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
DROP TRIGGER IF EXISTS trg_create_trial_subscription ON public.companies;
CREATE TRIGGER trg_create_trial_subscription AFTER INSERT ON public.companies
    FOR EACH ROW EXECUTE FUNCTION public.create_trial_subscription();

-- Empresas ja existentes: a do dono da plataforma e ISENTA; as demais entram em teste gratis
INSERT INTO public.subscriptions (company_id, status, is_exempt, trial_ends_at)
SELECT c.id,
       'TRIAL',
       EXISTS (SELECT 1 FROM public.profiles p WHERE p.company_id = c.id AND p.is_platform_owner),
       NOW() + make_interval(days => (SELECT trial_days FROM public.billing_settings WHERE id))
FROM public.companies c
ON CONFLICT (company_id) DO NOTHING;

REVOKE ALL ON FUNCTION public.compute_monthly_price_cents(INTEGER, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.active_employee_count(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.company_blocked(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.my_subscription_status() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_billing_overview() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_platform_owner_mfa() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_monthly_price_cents(INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.active_employee_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.company_blocked(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_subscription_status() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_billing_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_platform_owner_mfa() TO authenticated;

-- Aba Empresas do dono da plataforma (ver 20260919000009_owner_companies.sql)
CREATE OR REPLACE FUNCTION public.is_valid_cnpj(p_cnpj TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    d TEXT := regexp_replace(COALESCE(p_cnpj, ''), '\D', '', 'g');
    w1 INT[] := ARRAY[5,4,3,2,9,8,7,6,5,4,3,2];
    w2 INT[] := ARRAY[6,5,4,3,2,9,8,7,6,5,4,3,2];
    s INT; i INT; dv1 INT; dv2 INT;
BEGIN
    IF length(d) <> 14 OR d ~ '^(\d)\1{13}$' THEN RETURN FALSE; END IF;

    s := 0;
    FOR i IN 1..12 LOOP s := s + substr(d, i, 1)::int * w1[i]; END LOOP;
    dv1 := CASE WHEN s % 11 < 2 THEN 0 ELSE 11 - s % 11 END;

    s := 0;
    FOR i IN 1..13 LOOP s := s + substr(d, i, 1)::int * w2[i]; END LOOP;
    dv2 := CASE WHEN s % 11 < 2 THEN 0 ELSE 11 - s % 11 END;

    RETURN dv1 = substr(d, 13, 1)::int AND dv2 = substr(d, 14, 1)::int;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.owner_companies_detail()
RETURNS TABLE (
    id UUID, razao_social TEXT, nome_fantasia TEXT, cnpj TEXT, inscricao_estadual TEXT,
    created_at TIMESTAMPTZ, is_home BOOLEAN,
    admin_name TEXT, admin_email TEXT, employees INTEGER,
    sub_status TEXT, is_exempt BOOLEAN, blocked BOOLEAN, monthly_price_cents INTEGER
) AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.razao_social::text, c.nome_fantasia::text, c.cnpj::text, c.inscricao_estadual::text,
               c.created_at,
               c.id = (SELECT p.company_id FROM public.profiles p WHERE p.id = auth.uid()),
               adm.full_name::text, adm.email::text,
               public.active_employee_count(c.id),
               sub.status, COALESCE(sub.is_exempt, FALSE), public.company_blocked_internal(c.id),
               public.compute_monthly_price_cents(public.active_employee_count(c.id), c.id)
        FROM public.companies c
        LEFT JOIN public.subscriptions sub ON sub.company_id = c.id
        LEFT JOIN LATERAL (
            SELECT p.full_name, p.email FROM public.profiles p
            WHERE p.company_id = c.id AND p.role = 'RH_ADMIN' AND NOT p.is_platform_owner AND p.is_active
            ORDER BY p.created_at LIMIT 1
        ) adm ON TRUE
        ORDER BY c.created_at DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.owner_update_company(
    p_company_id UUID,
    p_razao_social TEXT,
    p_nome_fantasia TEXT,
    p_cnpj TEXT,
    p_inscricao_estadual TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_cnpj TEXT := regexp_replace(COALESCE(p_cnpj, ''), '\D', '', 'g');
    v_formatted TEXT;
    v_owner_id UUID := auth.uid();
    v_owner_email TEXT;
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    IF btrim(COALESCE(p_razao_social, '')) = '' OR btrim(COALESCE(p_nome_fantasia, '')) = '' THEN
        RAISE EXCEPTION 'Razao social e nome fantasia sao obrigatorios.' USING ERRCODE = '22023';
    END IF;
    IF NOT public.is_valid_cnpj(v_cnpj) THEN
        RAISE EXCEPTION 'CNPJ invalido.' USING ERRCODE = '22023';
    END IF;

    v_formatted := substr(v_cnpj,1,2) || '.' || substr(v_cnpj,3,3) || '.' || substr(v_cnpj,6,3) || '/' || substr(v_cnpj,9,4) || '-' || substr(v_cnpj,13,2);

    BEGIN
        UPDATE public.companies
        SET razao_social = btrim(p_razao_social), nome_fantasia = btrim(p_nome_fantasia),
            cnpj = v_formatted, inscricao_estadual = NULLIF(btrim(COALESCE(p_inscricao_estadual, '')), ''),
            updated_at = NOW()
        WHERE id = p_company_id;
    EXCEPTION WHEN unique_violation THEN
        RAISE EXCEPTION 'Ja existe outra empresa com este CNPJ.' USING ERRCODE = '23505';
    END;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002';
    END IF;

    SELECT email INTO v_owner_email FROM public.profiles WHERE id = v_owner_id;
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details, is_platform_support)
    VALUES (p_company_id, v_owner_id, COALESCE(v_owner_email, 'dono'), 'UPDATE', 'Cadastro da empresa',
            'Cadastro alterado pelo dono da plataforma.', TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Substituida pela Edge Function owner-companies
DROP FUNCTION IF EXISTS public.provision_client_company(TEXT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR);

REVOKE ALL ON FUNCTION public.is_valid_cnpj(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_companies_detail() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_update_company(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_valid_cnpj(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_companies_detail() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_update_company(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Contatos comerciais da landing (ver 20260919000010_contact_requests.sql)
CREATE TABLE IF NOT EXISTS public.contact_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT NOT NULL,
    employees_range TEXT NOT NULL,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'NOVO' CHECK (status IN ('NOVO', 'EM_CONTATO', 'CONVERTIDO', 'DESCARTADO')),
    consent_at TIMESTAMPTZ NOT NULL,
    ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_contact_requests_created ON public.contact_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_requests_ip ON public.contact_requests(ip_hash, created_at DESC);

ALTER TABLE public.contact_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_requests_owner_select" ON public.contact_requests;
DROP POLICY IF EXISTS "contact_requests_owner_update" ON public.contact_requests;
DROP POLICY IF EXISTS "contact_requests_owner_delete" ON public.contact_requests;
CREATE POLICY "contact_requests_owner_select" ON public.contact_requests FOR SELECT USING (public.is_platform_owner_mfa());
CREATE POLICY "contact_requests_owner_update" ON public.contact_requests FOR UPDATE
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());
-- LGPD: o dono pode apagar o contato a pedido do titular
CREATE POLICY "contact_requests_owner_delete" ON public.contact_requests FOR DELETE USING (public.is_platform_owner_mfa());
-- Sem policy de INSERT: a gravacao publica so acontece pela Edge Function (service_role)

REVOKE ALL ON public.contact_requests FROM anon;


-- ==============================================================================
-- 20260924000001_inactive_profiles_blocked.sql
-- Perfil inativo (ex-colaborador ou admissao ainda pendente) nao tem empresa nem papel de gestor/RH.
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'RH_ADMIN' AND is_active
    ) AND public.mfa_satisfied();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND is_active
          AND (role = 'GESTOR' OR (role = 'RH_ADMIN' AND public.mfa_satisfied()))
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner AND public.mfa_satisfied()),
        (SELECT CASE WHEN p.is_platform_owner
                       OR (p.is_active AND NOT public.company_blocked_internal(p.company_id))
                     THEN p.company_id END
           FROM public.profiles p WHERE p.id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ------------------------------------------------------------------------------
-- Fila de desligados: separa "ex-colaborador" de "admissao pendente" (ambos is_active = FALSE).
-- deactivated_at preenchido = foi desligado; NULL + inativo = admissao aguardando validacao.
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS deactivated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
GRANT SELECT (deactivated_at, deactivated_by) ON public.profiles TO authenticated;

CREATE OR REPLACE VIEW public.profiles_detail WITH (security_barrier = true) AS
SELECT
    p.id, p.company_id, p.full_name, p.email, p.role, p.cargo, p.departamento,
    p.gestor_id, p.data_admissao, p.is_platform_owner, p.is_active, p.created_at, p.updated_at,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.cpf END AS cpf,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.birth_date END AS birth_date,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.rg_number END AS rg_number,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.mother_name END AS mother_name,
    CASE WHEN p.id = auth.uid() OR public.is_admin_rh() THEN p.base_salary END AS base_salary,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.dependents_count END AS dependents_count,
    p.deactivated_at, p.deactivated_by
FROM public.profiles p
WHERE p.company_id = public.current_user_company_id() OR p.id = auth.uid();

-- ==============================================================================
-- MIGRATION: 20260924000002_terms_and_consents.sql
-- Peso juridico da minuta do contrato:
--  1) terms_acceptances: aceite eletronico VERSIONADO dos Termos de Uso e da Politica de Privacidade
--     (quem, qual versao, quando, hash do IP). Antes nao havia registro nenhum.
--  2) user_consents: consentimento para biometria facial e geolocalizacao gravado NO SERVIDOR
--     (antes o facial ficava so no localStorage do navegador: nao auditavel e some ao trocar de maquina).
-- Ambos sao registros de acrescimo (append-only): ninguem altera nem apaga, so o RPC insere.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.terms_acceptances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    ip_hash TEXT,
    user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_terms_acceptances_user ON public.terms_acceptances(user_id, version);

CREATE TABLE IF NOT EXISTS public.user_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose IN ('FACIAL', 'GEOLOCATION')),
    granted BOOLEAN NOT NULL,
    version TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_user_consents_user ON public.user_consents(user_id, purpose, created_at DESC);

ALTER TABLE public.terms_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.terms_acceptances FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_consents FROM authenticated, anon;

-- cada um le o proprio; o RH da empresa (com MFA) le os da empresa (prova do aceite); o dono le todos
DROP POLICY IF EXISTS "terms_acceptances_select" ON public.terms_acceptances;
CREATE POLICY "terms_acceptances_select" ON public.terms_acceptances FOR SELECT
    USING (user_id = auth.uid()
           OR (company_id = public.current_user_company_id() AND public.is_admin_rh())
           OR public.is_platform_owner_mfa());
DROP POLICY IF EXISTS "user_consents_select" ON public.user_consents;
CREATE POLICY "user_consents_select" ON public.user_consents FOR SELECT
    USING (user_id = auth.uid()
           OR (company_id = public.current_user_company_id() AND public.is_admin_rh())
           OR public.is_platform_owner_mfa());

CREATE OR REPLACE FUNCTION public.request_ip_hash()
RETURNS TEXT AS $$
    SELECT CASE WHEN ip IS NULL OR ip = '' THEN NULL
                ELSE encode(sha256(convert_to('grid-rh|' || ip, 'UTF8')), 'hex') END
    FROM (SELECT trim(split_part(COALESCE(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1)) AS ip) t;
$$ LANGUAGE sql STABLE;

-- Aceite dos Termos/Politica. Idempotente por (usuario, versao).
CREATE OR REPLACE FUNCTION public.accept_terms(p_version TEXT)
RETURNS VOID AS $$
DECLARE v_company UUID;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501'; END IF;
    IF p_version IS NULL OR length(trim(p_version)) = 0 THEN RAISE EXCEPTION 'Versao invalida.' USING ERRCODE = '22023'; END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RAISE EXCEPTION 'Perfil nao encontrado.' USING ERRCODE = 'P0002'; END IF;
    IF EXISTS (SELECT 1 FROM public.terms_acceptances WHERE user_id = auth.uid() AND version = p_version) THEN RETURN; END IF;
    INSERT INTO public.terms_acceptances (user_id, company_id, version, ip_hash, user_agent)
    VALUES (auth.uid(), v_company, p_version, public.request_ip_hash(),
            left(COALESCE(current_setting('request.headers', true)::json ->> 'user-agent', ''), 300));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.my_terms_accepted(p_version TEXT)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM public.terms_acceptances WHERE user_id = auth.uid() AND version = p_version);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Consentimento (concedido ou recusado): cada mudanca vira uma nova linha.
CREATE OR REPLACE FUNCTION public.record_consent(p_purpose TEXT, p_granted BOOLEAN, p_version TEXT)
RETURNS VOID AS $$
DECLARE v_company UUID;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501'; END IF;
    IF p_purpose <> 'GEOLOCATION' THEN RAISE EXCEPTION 'Finalidade invalida.' USING ERRCODE = '22023'; END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RAISE EXCEPTION 'Perfil nao encontrado.' USING ERRCODE = 'P0002'; END IF;
    INSERT INTO public.user_consents (user_id, company_id, purpose, granted, version, ip_hash)
    VALUES (auth.uid(), v_company, p_purpose, p_granted, p_version, public.request_ip_hash());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Ultimo estado de cada finalidade do usuario logado: [{purpose, granted, version, created_at}]
CREATE OR REPLACE FUNCTION public.my_consents()
RETURNS TABLE (purpose TEXT, granted BOOLEAN, version TEXT, created_at TIMESTAMPTZ) AS $$
    SELECT DISTINCT ON (c.purpose) c.purpose, c.granted, c.version, c.created_at
    FROM public.user_consents c WHERE c.user_id = auth.uid()
    ORDER BY c.purpose, c.created_at DESC;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.accept_terms(TEXT), public.my_terms_accepted(TEXT),
    public.record_consent(TEXT, BOOLEAN, TEXT), public.my_consents(), public.request_ip_hash() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_terms(TEXT), public.my_terms_accepted(TEXT),
    public.record_consent(TEXT, BOOLEAN, TEXT), public.my_consents() TO authenticated;

-- ==============================================================================
-- MIGRATION: 20260924000003_operations_support_status_erasure.sql
-- Itens da analise da minuta do contrato:
--  4) Encerrar empresa: erase_company_data() apaga TODOS os dados de uma empresa cancelada (so service_role,
--     chamada pela Edge Function owner-companies apos MFA + confirmacao do CNPJ) e deixa uma lapide
--     (company_erasures) como prova do cumprimento da eliminacao (DPA, item 8).
--  5) Suporte no sistema: support_tickets (com prazo de 1a resposta) e "solicitar cancelamento" (categoria).
--  6) Avisos de manutencao/incidente: platform_announcements + active_announcements() (publico, sem dado pessoal).
-- (Item 7, monitoramento, e a Edge Function health, sem tabela.)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 4) Encerramento de empresa
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.company_erasures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL,            -- sem FK: a empresa deixa de existir
    nome_fantasia TEXT NOT NULL,
    cnpj TEXT NOT NULL,
    erased_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    erased_by_email TEXT,
    counts JSONB NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.company_erasures ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.company_erasures FROM authenticated, anon;
DROP POLICY IF EXISTS "company_erasures_owner_select" ON public.company_erasures;
CREATE POLICY "company_erasures_owner_select" ON public.company_erasures FOR SELECT USING (public.is_platform_owner_mfa());

-- So o service_role executa (Edge Function). Recusa a empresa do proprio dono e assinatura nao cancelada.
CREATE OR REPLACE FUNCTION public.erase_company_data(p_company_id UUID, p_actor_email TEXT DEFAULT NULL)
RETURNS JSONB AS $$
DECLARE
    v_co public.companies%ROWTYPE;
    v_status TEXT;
    v_users UUID[];
    v_counts JSONB := '{}'::jsonb;
    n INT;
BEGIN
    SELECT * INTO v_co FROM public.companies WHERE id = p_company_id;
    IF v_co.id IS NULL THEN RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002'; END IF;
    IF EXISTS (SELECT 1 FROM public.profiles WHERE company_id = p_company_id AND is_platform_owner) THEN
        RAISE EXCEPTION 'Esta e a empresa do dono da plataforma: nao pode ser apagada.' USING ERRCODE = '42501';
    END IF;
    SELECT status INTO v_status FROM public.subscriptions WHERE company_id = p_company_id;
    IF v_status IS DISTINCT FROM 'CANCELED' THEN
        RAISE EXCEPTION 'Cancele a assinatura da empresa antes de encerrar (status atual: %).', COALESCE(v_status, 'sem assinatura')
            USING ERRCODE = '42501';
    END IF;

    SELECT COALESCE(array_agg(id), ARRAY[]::uuid[]) INTO v_users FROM public.profiles WHERE company_id = p_company_id;

    -- ordem: os vinculos RESTRICT primeiro; o resto cai em cascata com a empresa
    DELETE FROM public.data_subject_requests WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('solicitacoes_lgpd', n);
    DELETE FROM public.employee_feedbacks   WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('feedbacks', n);
    DELETE FROM public.user_trainings       WHERE company_id = p_company_id;
    DELETE FROM public.trainings            WHERE company_id = p_company_id;
    DELETE FROM public.pdi_goals            WHERE company_id = p_company_id;
    DELETE FROM public.evaluations          WHERE company_id = p_company_id;
    DELETE FROM public.climate_surveys      WHERE company_id = p_company_id;
    DELETE FROM public.documents            WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('documentos', n);
    DELETE FROM public.time_adjustments     WHERE company_id = p_company_id;
    DELETE FROM public.time_logs            WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('registros_de_ponto', n);
    DELETE FROM public.profiles             WHERE company_id = p_company_id; GET DIAGNOSTICS n = ROW_COUNT; v_counts := v_counts || jsonb_build_object('colaboradores', n);
    DELETE FROM public.companies            WHERE id = p_company_id;         -- cascata: assinatura, faturas, folha, auditoria, etc.

    INSERT INTO public.company_erasures (company_id, nome_fantasia, cnpj, erased_by_email, counts)
    VALUES (p_company_id, v_co.nome_fantasia, v_co.cnpj, p_actor_email, v_counts);

    RETURN jsonb_build_object('user_ids', to_jsonb(v_users), 'counts', v_counts);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
REVOKE ALL ON FUNCTION public.erase_company_data(UUID, TEXT) FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------------------------
-- 5) Suporte dentro do sistema
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('DUVIDA', 'INCIDENTE', 'CANCELAMENTO', 'OUTRO')),
    subject TEXT NOT NULL CHECK (length(subject) BETWEEN 3 AND 150),
    message TEXT NOT NULL CHECK (length(message) BETWEEN 3 AND 4000),
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
    first_response_due_at TIMESTAMPTZ NOT NULL,
    owner_response TEXT,
    responded_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_company ON public.support_tickets(company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_open ON public.support_tickets(status, first_response_due_at) WHERE status <> 'RESOLVED';
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.support_tickets FROM authenticated, anon;

-- quem abriu, o RH da empresa e o dono da plataforma leem
DROP POLICY IF EXISTS "support_tickets_select" ON public.support_tickets;
CREATE POLICY "support_tickets_select" ON public.support_tickets FOR SELECT
    USING ((company_id = public.current_user_company_id() AND (created_by = auth.uid() OR public.is_admin_rh()))
           OR public.is_platform_owner_mfa());

-- Abre chamado (gestor ou RH). Empresa bloqueada por inadimplencia tambem pode: e como ela fala com voce.
-- Prazo de 1a resposta: incidente 4h, demais 2 dias (corridos; o SLA do contrato fala em horas UTEIS).
CREATE OR REPLACE FUNCTION public.create_support_ticket(p_category TEXT, p_subject TEXT, p_message TEXT)
RETURNS UUID AS $$
DECLARE v_company UUID; v_id UUID;
BEGIN
    IF NOT public.is_manager_or_admin() THEN
        RAISE EXCEPTION 'Apenas gestor ou RH (com MFA) abre chamados.' USING ERRCODE = '42501';
    END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    INSERT INTO public.support_tickets (company_id, created_by, category, subject, message, first_response_due_at)
    VALUES (v_company, auth.uid(), p_category, trim(p_subject), trim(p_message),
            clock_timestamp() + CASE WHEN p_category = 'INCIDENTE' THEN interval '4 hours' ELSE interval '2 days' END)
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Dono responde / muda o status
CREATE OR REPLACE FUNCTION public.owner_respond_ticket(p_id UUID, p_response TEXT, p_status TEXT)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    IF p_status NOT IN ('OPEN', 'IN_PROGRESS', 'RESOLVED') THEN
        RAISE EXCEPTION 'Status invalido.' USING ERRCODE = '22023';
    END IF;
    UPDATE public.support_tickets
       SET owner_response = COALESCE(NULLIF(trim(p_response), ''), owner_response),
           responded_at = CASE WHEN NULLIF(trim(p_response), '') IS NOT NULL THEN clock_timestamp() ELSE responded_at END,
           status = p_status,
           resolved_at = CASE WHEN p_status = 'RESOLVED' THEN clock_timestamp() ELSE NULL END
     WHERE id = p_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- 6) Avisos de manutencao / incidente
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kind TEXT NOT NULL CHECK (kind IN ('MAINTENANCE', 'INCIDENT', 'INFO')),
    title TEXT NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
    body TEXT NOT NULL CHECK (length(body) BETWEEN 3 AND 1000),
    starts_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    ends_at TIMESTAMPTZ,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "platform_announcements_owner_all" ON public.platform_announcements;
CREATE POLICY "platform_announcements_owner_all" ON public.platform_announcements FOR ALL
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());
REVOKE ALL ON public.platform_announcements FROM anon;

-- Publico (pagina de status e banner): so avisos que ainda nao terminaram; nenhum dado pessoal.
CREATE OR REPLACE FUNCTION public.active_announcements()
RETURNS TABLE (id UUID, kind TEXT, title TEXT, body TEXT, starts_at TIMESTAMPTZ, ends_at TIMESTAMPTZ) AS $$
    SELECT a.id, a.kind, a.title, a.body, a.starts_at, a.ends_at
    FROM public.platform_announcements a
    WHERE a.ends_at IS NULL OR a.ends_at > clock_timestamp()
    ORDER BY a.starts_at;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.create_support_ticket(TEXT, TEXT, TEXT), public.owner_respond_ticket(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_support_ticket(TEXT, TEXT, TEXT), public.owner_respond_ticket(UUID, TEXT, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.active_announcements() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.active_announcements() TO anon, authenticated;

-- ------------------------------------------------------------------------------
-- MIGRATION: 20260925000001_remove_facial_recognition.sql
-- (coluna companies.require_facial_recognition removida acima; record_consent so aceita GEOLOCATION)
-- ------------------------------------------------------------------------------

-- ------------------------------------------------------------------------------
-- MIGRATION: 20261007000001_time_punch_offline_and_server_time.sql
-- (time_logs.client_timestamp e submitted_offline; funcao server_time(); register_and_sign_time_punch
--  ganha p_client_timestamp e p_offline. Horario oficial continua sendo o do servidor. Definicao completa
--  da funcao no arquivo da migracao.)
-- ------------------------------------------------------------------------------
ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS client_timestamp TIMESTAMPTZ;
ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS submitted_offline BOOLEAN NOT NULL DEFAULT FALSE;
CREATE OR REPLACE FUNCTION public.server_time() RETURNS TIMESTAMPTZ AS $$ SELECT clock_timestamp(); $$ LANGUAGE sql STABLE;
REVOKE ALL ON FUNCTION public.server_time() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.server_time() TO authenticated;
