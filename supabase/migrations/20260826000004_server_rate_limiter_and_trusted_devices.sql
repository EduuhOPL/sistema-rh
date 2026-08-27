-- ==============================================================================
-- MIGRATION: 20260826000004_server_rate_limiter_and_trusted_devices.sql
-- Descrição: Sistema server-side de Rate Limiting (Sliding Window) e 
--            Gestão/Validação de Dispositivos Confiáveis (Trusted Devices)
-- ==============================================================================

-- 1. TABELA DE RATE LIMITING SERVER-SIDE
CREATE TABLE IF NOT EXISTS public.security_rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier TEXT NOT NULL,
    action TEXT NOT NULL,
    bucket_timestamps TIMESTAMPTZ[] NOT NULL DEFAULT ARRAY[]::TIMESTAMPTZ[],
    locked_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_rate_limit_identifier_action UNIQUE (identifier, action)
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_identifier_action ON public.security_rate_limits(identifier, action);

-- Habilitar RLS (acesso restrito)
ALTER TABLE public.security_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rate_limits_admin_only" ON public.security_rate_limits
    FOR ALL USING (public.is_admin_rh());

-- Função RPC atômica de verificação de Rate Limit (Sliding Window)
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
    -- Obter ou inicializar registro com lock pessimista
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

    -- 1. Checar se está bloqueado por lockout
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

    -- 2. Filtrar requisições que caíram fora da janela deslizante
    SELECT ARRAY_AGG(ts ORDER BY ts ASC)
    INTO v_filtered_timestamps
    FROM UNNEST(v_record.bucket_timestamps) AS ts
    WHERE ts > v_threshold;

    IF v_filtered_timestamps IS NULL THEN
        v_filtered_timestamps := ARRAY[]::TIMESTAMPTZ[];
    END IF;

    -- 3. Verificar se ultrapassou o limite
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

    -- 4. Registrar a requisição atual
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


-- 2. TABELA DE DISPOSITIVOS CONFIÁVEIS (TRUSTED DEVICES)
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

CREATE INDEX IF NOT EXISTS idx_user_devices_lookup ON public.user_trusted_devices(user_id, fingerprint_hash);

-- Habilitar RLS em Dispositivos Confiáveis
ALTER TABLE public.user_trusted_devices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_trusted_devices_policy" ON public.user_trusted_devices
    FOR ALL USING (
        user_id = auth.uid() 
        OR public.is_admin_rh() 
        OR public.is_gestor_of(user_id)
    );

-- Função RPC para registro seguro de dispositivo confiável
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

-- Função RPC para verificar se um dispositivo é confiável
CREATE OR REPLACE FUNCTION public.is_device_trusted(
    p_user_id UUID,
    p_fingerprint_hash TEXT
)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 
        FROM public.user_trusted_devices
        WHERE user_id = p_user_id 
          AND fingerprint_hash = p_fingerprint_hash 
          AND is_trusted = TRUE
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;


-- 3. REFORÇO NO TRIGGER DE PONTO: DEBOUNCE E ATUALIZAÇÃO DE DISPOSITIVO
CREATE OR REPLACE FUNCTION public.fn_enforce_time_log_integrity()
RETURNS TRIGGER AS $$
DECLARE
    v_actual_prev_hash TEXT;
    v_canonical_payload TEXT;
    v_last_punch_ts TIMESTAMPTZ;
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

        -- Trava de Rate Limit no Servidor: Debounce mínimo de 5 segundos entre batidas consecutivas
        SELECT timestamp INTO v_last_punch_ts
        FROM public.time_logs
        WHERE user_id = NEW.user_id
        ORDER BY timestamp DESC, created_at DESC
        LIMIT 1;

        IF v_last_punch_ts IS NOT NULL AND (NEW.timestamp - v_last_punch_ts) < interval '5 seconds' THEN
            RAISE EXCEPTION 'Rate limit de ponto violado: intervalo mínimo de 5 segundos entre registros não respeitado.'
                USING ERRCODE = '42901';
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

        -- Atualizar timestamp de último uso do dispositivo se cadastrado
        IF NEW.device_info IS NOT NULL THEN
            UPDATE public.user_trusted_devices
            SET last_used_at = NEW.timestamp
            WHERE user_id = NEW.user_id AND fingerprint_hash = NEW.device_info;
        END IF;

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
