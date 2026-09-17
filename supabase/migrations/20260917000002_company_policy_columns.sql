-- ==============================================================================
-- MIGRATION: 20260917000002_company_policy_columns.sql
-- Descrição: Configurações & Parâmetros do Sistema (CompanySettingsScreen) tinha
--            varios campos editaveis (Biometria Facial, Ponto Offline, Banco de
--            Horas, alertas de Automacoes) sem NENHUMA coluna correspondente -
--            "Salvar Alteracoes" mostrava sucesso mas o valor nunca persistia,
--            resetando ao padrao a cada reload. Descoberto ao revisar
--            minuciosamente as abas de Configuracoes.
-- ==============================================================================

ALTER TABLE public.companies
    ADD COLUMN IF NOT EXISTS require_facial_recognition BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS allow_offline_clockin BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS banco_horas_rule VARCHAR(20) NOT NULL DEFAULT 'MENSAL',
    ADD COLUMN IF NOT EXISTS alert_manager_overtime BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS alert_unjustified_absence BOOLEAN NOT NULL DEFAULT TRUE;
