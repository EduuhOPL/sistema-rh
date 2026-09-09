-- ==============================================================================
-- MIGRATION: 20260909000002_audit_logs.sql
-- Descrição: Tabela real de trilha de auditoria. AuditTrailScreen mostrava 4
--            linhas 100% hardcoded (com os e-mails demo antigos) e não
--            existia nenhuma tabela de log no banco, apesar da tela de login
--            prometer "todo acesso a dado pessoal registrado, com ator, IP e
--            dispositivo". IP não é capturado (não há como o navegador saber
--            seu IP público real de forma confiável sem um serviço externo,
--            e não existe backend próprio aqui além do PostgREST/Edge
--            Functions do Supabase) — melhor deixar nulo do que inventar.
-- ==============================================================================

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

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_policy" ON public.audit_logs;
CREATE POLICY "audit_logs_policy" ON public.audit_logs
    FOR ALL USING (company_id = public.current_user_company_id());
