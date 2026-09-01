-- ==============================================================================
-- MIGRATION: 20260901000001_documents_signature_columns.sql
-- Descrição: Adiciona os campos de assinatura eletrônica e validade que o
--            Prontuário Digital precisa e ainda não existiam em documents
--            (a tela usava esses campos só em estado local, nunca persistidos).
-- ==============================================================================

ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS expiration_date DATE;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS requires_signature BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS is_signed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS signed_ip INET;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS signed_user_agent TEXT;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS signature_hash VARCHAR(64);
