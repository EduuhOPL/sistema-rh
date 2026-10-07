-- ==============================================================================
-- MIGRATION: 20261007000001_time_punch_offline_and_server_time.sql
-- Descricao: (1) preserva o horario real da batida feita sem internet, sem alterar o horario
--            oficial assinado (sempre o do servidor); (2) expoe o horario do servidor para o
--            relogio da tela de ponto.
--
-- Horario oficial = horario do servidor no momento em que a batida chega (inalterado e dentro da
-- assinatura SHA-256). Para batidas enviadas depois de um periodo offline, o horario que o
-- aparelho registrou fica em client_timestamp, FORA da assinatura, junto de submitted_offline.
-- E informacao declarada pelo aparelho (nao e prova): serve para o RH e para a auditoria.
--
-- Compativel com o cliente antigo: os dois parametros novos tem valor padrao.
-- ==============================================================================

ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS client_timestamp TIMESTAMPTZ;
ALTER TABLE public.time_logs ADD COLUMN IF NOT EXISTS submitted_offline BOOLEAN NOT NULL DEFAULT FALSE;

-- Horario do servidor para o relogio da tela (so usuarios autenticados).
CREATE OR REPLACE FUNCTION public.server_time()
RETURNS TIMESTAMPTZ AS $$
    SELECT clock_timestamp();
$$ LANGUAGE sql STABLE;

REVOKE ALL ON FUNCTION public.server_time() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.server_time() TO authenticated;

-- Substitui a funcao (a assinatura muda; sem o DROP ficariam duas versoes).
DROP FUNCTION IF EXISTS public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT);

CREATE OR REPLACE FUNCTION public.register_and_sign_time_punch(
    p_type time_log_type_enum,
    p_pin TEXT,
    p_latitude NUMERIC DEFAULT 0,
    p_longitude NUMERIC DEFAULT 0,
    p_device_info TEXT DEFAULT 'WEB_BROWSER',
    p_client_timestamp TIMESTAMPTZ DEFAULT NULL,
    p_offline BOOLEAN DEFAULT FALSE
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_company_id UUID;
    v_stored_pin_hash TEXT;
    v_new_id UUID;
    v_timestamp TIMESTAMPTZ;
    v_client_ts TIMESTAMPTZ;
    v_previous_hash TEXT;
    v_raw_payload TEXT;
    v_signature_hash TEXT;
    v_inserted_record RECORD;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado. Operação negada (Portaria 671).'
            USING ERRCODE = '42501';
    END IF;

    IF p_pin IS NULL OR length(p_pin) != 4 OR p_pin !~ '^[0-9]{4}$' THEN
        RAISE EXCEPTION 'PIN inválido: são exigidos exatamente 4 dígitos numéricos.'
            USING ERRCODE = '22023';
    END IF;

    SELECT company_id INTO v_company_id FROM public.profiles WHERE id = v_user_id;
    IF v_company_id IS NULL THEN
        RAISE EXCEPTION 'Perfil do colaborador ou empresa não encontrada.'
            USING ERRCODE = 'P0002';
    END IF;

    SELECT pin_hash INTO v_stored_pin_hash FROM public.user_pins WHERE user_id = v_user_id;

    -- Confiança no primeiro uso: a primeira batida cadastra o PIN, as seguintes exigem o mesmo.
    IF v_stored_pin_hash IS NULL THEN
        INSERT INTO public.user_pins (user_id, pin_hash)
        VALUES (v_user_id, crypt(p_pin, gen_salt('bf')));
    ELSIF crypt(p_pin, v_stored_pin_hash) != v_stored_pin_hash THEN
        RAISE EXCEPTION 'PIN incorreto.' USING ERRCODE = '28P01';
    END IF;

    v_new_id := gen_random_uuid();
    v_timestamp := NOW();

    -- Horario declarado pelo aparelho: so e guardado quando e plausivel (nos ultimos 30 dias e
    -- nao no futuro, com 5 minutos de tolerancia). Fora disso e descartado, nunca corrigido.
    IF p_client_timestamp IS NOT NULL
       AND p_client_timestamp <= v_timestamp + INTERVAL '5 minutes'
       AND p_client_timestamp >= v_timestamp - INTERVAL '30 days' THEN
        v_client_ts := p_client_timestamp;
    END IF;

    SELECT signature_hash INTO v_previous_hash
    FROM public.time_logs
    WHERE user_id = v_user_id
    ORDER BY timestamp DESC, created_at DESC
    LIMIT 1;

    IF v_previous_hash IS NULL OR v_previous_hash = '' THEN
        v_previous_hash := 'GENESIS_BLOCK_2026';
    END IF;

    v_raw_payload := v_new_id::text || '|' ||
                     v_user_id::text || '|' ||
                     p_type::text || '|' ||
                     to_char(v_timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' ||
                     COALESCE(p_latitude, 0)::text || '|' ||
                     COALESCE(p_longitude, 0)::text || '|' ||
                     COALESCE(p_device_info, 'DEV_DEFAULT') || '|' ||
                     v_previous_hash;

    v_signature_hash := encode(digest(v_raw_payload, 'sha256'), 'hex');

    INSERT INTO public.time_logs (
        id, company_id, user_id, timestamp, type, latitude, longitude,
        device_info, previous_hash, signature_hash, created_at,
        client_timestamp, submitted_offline
    ) VALUES (
        v_new_id, v_company_id, v_user_id, v_timestamp, p_type, p_latitude, p_longitude,
        p_device_info, v_previous_hash, v_signature_hash, v_timestamp,
        v_client_ts, COALESCE(p_offline, FALSE)
    )
    RETURNING * INTO v_inserted_record;

    RETURN jsonb_build_object(
        'id', v_inserted_record.id,
        'company_id', v_inserted_record.company_id,
        'user_id', v_inserted_record.user_id,
        'timestamp', v_inserted_record.timestamp,
        'type', v_inserted_record.type,
        'latitude', v_inserted_record.latitude,
        'longitude', v_inserted_record.longitude,
        'device_info', v_inserted_record.device_info,
        'previous_hash', v_inserted_record.previous_hash,
        'signature_hash', v_inserted_record.signature_hash,
        'client_timestamp', v_inserted_record.client_timestamp,
        'submitted_offline', v_inserted_record.submitted_offline,
        'alg', 'SHA-256-SERVER',
        'created_at', v_inserted_record.created_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT, TIMESTAMPTZ, BOOLEAN) TO authenticated;
