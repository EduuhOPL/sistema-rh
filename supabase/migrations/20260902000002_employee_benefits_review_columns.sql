-- ==============================================================================
-- MIGRATION: 20260902000002_employee_benefits_review_columns.sql
-- Descrição: Colunas de auditoria de aprovação para o autoatendimento de
--            benefícios. employee_benefits.status passa a admitir também
--            'PENDENTE' e 'RECUSADO' (coluna já é VARCHAR livre, sem enum,
--            então não precisa de migração para os novos valores) — só
--            faltam reviewed_by/reviewed_at para registrar quem aprovou,
--            no mesmo padrão já usado em vacation_requests e time_adjustments.
-- ==============================================================================

ALTER TABLE public.employee_benefits ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.employee_benefits ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
