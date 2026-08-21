-- ==============================================================================
-- MIGRATION: 20260821000004_enterprise_hr_expansion.sql
-- Descrição: Expansão Enterprise com 6 novos módulos:
--            1. Folha de Pagamento (Payroll & eSocial)
--            2. Recrutamento & Seleção (ATS)
--            3. Plano de Carreira e Sucessão
--            4. Gestão de Benefícios
--            5. Diversidade & Inclusão (D&I com LGPD)
--            6. Portal do Candidato
-- ==============================================================================

-- 1. ENUMS ADICIONAIS
CREATE TYPE job_opening_status_enum AS ENUM ('DRAFT', 'OPEN', 'PAUSED', 'CLOSED', 'CANCELLED');
CREATE TYPE candidate_stage_enum AS ENUM (
    'INSCRITO', 'TRIAGEM_CV', 'ENTREVISTA_RH', 'TESTE_TECNICO', 'ENTREVISTA_GESTOR', 'PROPOSTA', 'CONTRATADO', 'DESQUALIFICADO'
);
CREATE TYPE employment_type_enum AS ENUM ('CLT', 'PJ', 'ESTAGIO', 'TEMPORARIO', 'JOVEM_APRENDIZ');
CREATE TYPE work_modality_enum AS ENUM ('PRESENCIAL', 'HIBRIDO', 'REMOTO');
CREATE TYPE readiness_level_enum AS ENUM ('PRONTO_AGORA', '1_A_2_ANOS', '3_MAIS_ANOS', 'EM_EMERGENCIA');
CREATE TYPE benefit_category_enum AS ENUM (
    'TRANSPORTE', 'ALIMENTACAO_REFEICAO', 'SAUDE', 'ODONTOLOGICO', 'BEM_ESTAR', 'SEGURO_VIDA', 'OUTROS'
);
CREATE TYPE payslip_type_enum AS ENUM ('FOLHA_MENSAL', 'ADIANTAMENTO', 'DECIMO_TERCEIRO_1', 'DECIMO_TERCEIRO_2', 'FERIAS', 'RESCISAO');
CREATE TYPE payslip_item_type_enum AS ENUM ('PROVENTO', 'DESCONTO', 'INFORMATIVA');
CREATE TYPE esocial_event_type_enum AS ENUM ('S-1200', 'S-1210', 'S-2200', 'S-2230', 'S-2299');
CREATE TYPE esocial_status_enum AS ENUM ('GERADO', 'ENVIADO', 'PROCESSADO_SUCESSO', 'ERRO_VALIDACAO');

-- ==============================================================================
-- 2. RECRUTAMENTO & SELEÇÃO (ATS) E PORTAL DO CANDIDATO
-- ==============================================================================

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

CREATE TRIGGER trg_job_openings_updated_at
    BEFORE UPDATE ON public.job_openings
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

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

CREATE TRIGGER trg_candidate_applications_updated_at
    BEFORE UPDATE ON public.candidate_applications
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ==============================================================================
-- 3. PLANO DE CARREIRA, COMPETÊNCIAS E SUCESSÃO
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.career_tracks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    track_name VARCHAR(150) NOT NULL, -- Ex: "Engenharia de Software", "Produto", "Vendas"
    level_order INTEGER NOT NULL DEFAULT 1, -- 1=Junior, 2=Pleno, 3=Senior, 4=Especialista/Lider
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
    category VARCHAR(100) NOT NULL DEFAULT 'Técnica', -- Técnica, Liderança, Comportamental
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

-- ==============================================================================
-- 4. GESTÃO DE BENEFÍCIOS CORPORATIVOS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.benefits_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    category benefit_category_enum NOT NULL DEFAULT 'ALIMENTACAO_REFEICAO',
    provider_name VARCHAR(150) NOT NULL, -- Ex: "Ticket", "Alelo", "Bradesco Saúde", "Gympass"
    cost_company NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    cost_employee NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    employee_discount_percentage NUMERIC(5,2) DEFAULT 0.00, -- Ex: 6% para Vale Transporte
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
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, benefit_id)
);

-- ==============================================================================
-- 5. FOLHA DE PAGAMENTO (PAYROLL) & ESOCIAL
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.payroll_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    reference_year INTEGER NOT NULL,
    reference_month INTEGER NOT NULL,
    run_type payslip_type_enum NOT NULL DEFAULT 'FOLHA_MENSAL',
    status VARCHAR(50) NOT NULL DEFAULT 'DRAFT', -- DRAFT, CALCULATED, APPROVED, CLOSED
    total_gross NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_discounts NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_net NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_fgts NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total_inss_patronal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    employees_count INTEGER NOT NULL DEFAULT 0,
    calculated_at TIMESTAMPTZ,
    closed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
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
    rubric_code VARCHAR(50) NOT NULL, -- Ex: '1000' (Salario), '1010' (Hora Extra 50%), '9000' (INSS)
    description VARCHAR(255) NOT NULL,
    item_type payslip_item_type_enum NOT NULL,
    reference_quantity NUMERIC(6,2), -- Ex: 220 horas, 10 horas extras, 7.5% INSS
    amount NUMERIC(10,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.esocial_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    event_type esocial_event_type_enum NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    reference_period VARCHAR(7) NOT NULL, -- "2026-08"
    status esocial_status_enum NOT NULL DEFAULT 'GERADO',
    receipt_number VARCHAR(100),
    payload_xml TEXT,
    payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 6. DIVERSIDADE & INCLUSÃO (LGPD COMPLIANT DEMOGRAPHICS)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.diversity_demographics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    gender_identity VARCHAR(50), -- Feminino, Masculino, Não-binário, Outro, Prefiro não informar
    sexual_orientation VARCHAR(50),
    race_ethnicity VARCHAR(50), -- Branca, Preta, Parda, Indígena, Amarela, Prefiro não informar
    is_pcd BOOLEAN NOT NULL DEFAULT FALSE,
    pcd_type VARCHAR(100),
    consent_lgpd BOOLEAN NOT NULL DEFAULT TRUE,
    consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 7. ÍNDICES DE PERFORMANCE E RLS
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_jobs_company_status ON public.job_openings(company_id, status);
CREATE INDEX IF NOT EXISTS idx_candidates_job_stage ON public.candidate_applications(job_id, current_stage);
CREATE INDEX IF NOT EXISTS idx_payslips_run_user ON public.payslips(payroll_run_id, user_id);
CREATE INDEX IF NOT EXISTS idx_esocial_company_event ON public.esocial_events(company_id, event_type, reference_period);

ALTER TABLE public.job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.career_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_competencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.succession_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.benefits_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslip_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.esocial_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diversity_demographics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "job_openings_policy" ON public.job_openings FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "candidate_applications_policy" ON public.candidate_applications FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "payroll_runs_policy" ON public.payroll_runs FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "payslips_policy" ON public.payslips FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "benefits_policy" ON public.benefits_catalog FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
CREATE POLICY "diversity_policy" ON public.diversity_demographics FOR ALL USING (company_id = public.current_user_company_id() OR auth.uid() IS NULL);
