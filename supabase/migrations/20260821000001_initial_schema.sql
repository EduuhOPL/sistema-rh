-- ==============================================================================
-- MIGRATION: 20260821000001_initial_schema.sql
-- Descrição: Estrutura inicial do CoreRH (Schema Base)
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE user_role_enum AS ENUM ('COLABORADOR', 'GESTOR', 'RH_ADMIN');
CREATE TYPE document_type_enum AS ENUM (
    'RG', 'CPF', 'CNH', 'COMPROVANTE_RESIDENCIA', 
    'DIPLOMA', 'CONTRATO_TRABALHO', 'ATESTADO_MEDICO', 'OUTROS'
);
CREATE TYPE validation_status_enum AS ENUM ('PENDENTE', 'VALIDADO', 'REJEITADO');
CREATE TYPE time_log_type_enum AS ENUM ('ENTRADA', 'SAIDA', 'PAUSA_INICIO', 'PAUSA_FIM');
CREATE TYPE adjustment_type_enum AS ENUM (
    'ESQUECIMENTO_PONTO', 'ATESTADO_MEDICO', 'SOLICITACAO_FOLGA', 'ERRO_SISTEMA', 'OUTROS'
);
CREATE TYPE adjustment_status_enum AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- Função utilitária para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
