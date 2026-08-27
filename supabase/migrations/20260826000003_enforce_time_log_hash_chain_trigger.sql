-- ==============================================================================
-- MIGRATION: 20260826000003_enforce_time_log_hash_chain_trigger.sql
-- Descrição: Trigger server-side obrigatório para cálculo, validação de encadeamento
--            e imutabilidade de registros de ponto eletrônico (Portaria 671 MTP / REP-P).
--            Garante que o banco de dados recalcule e valide qualquer valor enviado pelo cliente.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Função de trigger para integridade e imutabilidade de time_logs
CREATE OR REPLACE FUNCTION public.fn_enforce_time_log_integrity()
RETURNS TRIGGER AS $$
DECLARE
    v_actual_prev_hash TEXT;
    v_canonical_payload TEXT;
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Garantir ID do registro
        IF NEW.id IS NULL THEN
            NEW.id := gen_random_uuid();
        END IF;

        -- Garantir Timestamp oficial (se nulo, usa NOW())
        IF NEW.timestamp IS NULL THEN
            NEW.timestamp := NOW();
        END IF;

        -- Garantir created_at
        IF NEW.created_at IS NULL THEN
            NEW.created_at := NEW.timestamp;
        END IF;

        -- Resolver company_id do usuário se não informado
        IF NEW.company_id IS NULL THEN
            SELECT company_id INTO NEW.company_id 
            FROM public.profiles 
            WHERE id = NEW.user_id;
        END IF;

        -- Buscar o hash oficial do último registro do colaborador no banco (Server Authority)
        SELECT signature_hash INTO v_actual_prev_hash
        FROM public.time_logs
        WHERE user_id = NEW.user_id
        ORDER BY timestamp DESC, created_at DESC
        LIMIT 1;

        IF v_actual_prev_hash IS NULL OR v_actual_prev_hash = '' THEN
            v_actual_prev_hash := 'GENESIS_BLOCK_2026';
        END IF;

        -- Forçar o encadeamento com a autoridade do servidor
        NEW.previous_hash := v_actual_prev_hash;

        -- Construir o payload canônico oficial
        v_canonical_payload := NEW.id::text || '|' || 
                               NEW.user_id::text || '|' || 
                               NEW.type::text || '|' || 
                               to_char(NEW.timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || 
                               COALESCE(NEW.latitude, 0)::text || '|' || 
                               COALESCE(NEW.longitude, 0)::text || '|' || 
                               COALESCE(NEW.device_info, 'DEV_DEFAULT') || '|' || 
                               NEW.previous_hash;

        -- Recalcular e forçar o signature_hash oficial via pgcrypto no servidor
        NEW.signature_hash := encode(digest(v_canonical_payload, 'sha256'), 'hex');

        RETURN NEW;

    ELSIF TG_OP = 'UPDATE' THEN
        -- Proteção de Imutabilidade (Portaria 671 MTP - Art. 75)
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

-- 2. Trigger anexado à tabela public.time_logs
DROP TRIGGER IF EXISTS trg_time_logs_integrity ON public.time_logs;

CREATE TRIGGER trg_time_logs_integrity
    BEFORE INSERT OR UPDATE ON public.time_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.fn_enforce_time_log_integrity();


-- 3. Função de Auditoria Criptográfica Completa da Cadeia de Ponto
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
    FOR r IN (
        SELECT *
        FROM public.time_logs
        WHERE user_id = p_user_id
        ORDER BY timestamp ASC, created_at ASC
    ) LOOP
        -- Recomputar hash canônico do bloco
        v_payload := r.id::text || '|' || 
                     r.user_id::text || '|' || 
                     r.type::text || '|' || 
                     to_char(r.timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || 
                     COALESCE(r.latitude, 0)::text || '|' || 
                     COALESCE(r.longitude, 0)::text || '|' || 
                     COALESCE(r.device_info, 'DEV_DEFAULT') || '|' || 
                     r.previous_hash;

        v_recomputed := encode(digest(v_payload, 'sha256'), 'hex');

        -- Verificar integridade do bloco e do encadeamento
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

        -- Retornar linha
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

        -- Próximo bloco esperado
        v_expected_prev := r.signature_hash;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;
