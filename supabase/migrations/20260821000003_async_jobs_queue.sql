-- ==============================================================================
-- MIGRATION: 20260821000003_async_jobs_queue.sql
-- Descrição: Fila de mensageria assíncrona para tarefas pesadas (AEJ, lote PDF,
--            notificações em massa e consolidação analítica).
-- ==============================================================================

CREATE TYPE job_type_enum AS ENUM (
    'GENERATE_AEJ_REPORT',
    'EXPORT_BATCH_TIMESHEETS_PDF',
    'SEND_BULK_NOTIFICATIONS',
    'RECALCULATE_ANALYTICS_METRICS',
    'PROCESS_OCR_BATCH'
);

CREATE TYPE job_status_enum AS ENUM (
    'QUEUED',
    'PROCESSING',
    'COMPLETED',
    'FAILED',
    'CANCELLED'
);

CREATE TABLE IF NOT EXISTS public.background_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    job_type job_type_enum NOT NULL,
    status job_status_enum NOT NULL DEFAULT 'QUEUED',
    priority INTEGER NOT NULL DEFAULT 1, -- 1=Normal, 2=Alta, 3=Urgente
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

CREATE TRIGGER trg_background_jobs_updated_at
    BEFORE UPDATE ON public.background_jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Índices de fila
CREATE INDEX IF NOT EXISTS idx_jobs_status_priority ON public.background_jobs(status, priority DESC, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_jobs_company_user ON public.background_jobs(company_id, created_by);

-- RLS para Jobs
ALTER TABLE public.background_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "jobs_tenant_policy" ON public.background_jobs
    FOR ALL USING (
        company_id = public.current_user_company_id()
        OR auth.uid() IS NULL
    );
