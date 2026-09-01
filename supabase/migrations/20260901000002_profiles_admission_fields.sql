-- ==============================================================================
-- MIGRATION: 20260901000002_profiles_admission_fields.sql
-- Descrição: Campos de admissão (CNH/RG via OCR) usados por OnboardingScreen e
--            OnboardingValidationScreen, que hoje só existem em estado local.
--            Um profile pendente é criado com is_active = false até o RH aprovar.
-- ==============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS birth_date DATE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS rg_number VARCHAR(20);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mother_name VARCHAR(255);
