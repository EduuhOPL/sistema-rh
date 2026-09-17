-- ==============================================================================
-- MIGRATION: 20260917000003_real_pin_verification.sql
-- Descrição: register_and_sign_time_punch nunca recebia nem verificava o PIN -
--            a assinatura RPC era (tipo, lat, lng, device_info), sem nenhum
--            parametro de PIN. A tela promete "Autenticação por posse do
--            dispositivo + PIN de segurança + Geofencing" (exigencia da
--            Portaria 671/MTP para REP-P), mas o PIN era decorativo: qualquer
--            4 digitos batia o ponto normalmente. Confirmado ao vivo digitando
--            "1234" e recebendo um comprovante assinado valido.
--
--            Corrigido com o mesmo padrao de "confianca no primeiro uso" ja
--            usado para dispositivo confiavel neste sistema: a primeira batida
--            de cada colaborador registra o PIN digitado (hash bcrypt via
--            pgcrypto), as batidas seguintes exigem o mesmo PIN.
-- ==============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS pin_hash TEXT;

CREATE OR REPLACE FUNCTION public.register_and_sign_time_punch(
    p_type time_log_type_enum,
    p_pin TEXT,
    p_latitude NUMERIC DEFAULT 0,
    p_longitude NUMERIC DEFAULT 0,
    p_device_info TEXT DEFAULT 'WEB_BROWSER'
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_company_id UUID;
    v_stored_pin_hash TEXT;
    v_new_id UUID;
    v_timestamp TIMESTAMPTZ;
    v_previous_hash TEXT;
    v_raw_payload TEXT;
    v_signature_hash TEXT;
    v_inserted_record RECORD;
BEGIN
    -- 1. Validar autenticação do usuário
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado. Operação negada (Portaria 671).'
            USING ERRCODE = '42501';
    END IF;

    IF p_pin IS NULL OR length(p_pin) != 4 OR p_pin !~ '^[0-9]{4}$' THEN
        RAISE EXCEPTION 'PIN inválido: são exigidos exatamente 4 dígitos numéricos.'
            USING ERRCODE = '22023';
    END IF;

    -- 2. Obter company_id e PIN cadastrado do usuário ativo
    SELECT company_id, pin_hash INTO v_company_id, v_stored_pin_hash
    FROM public.profiles
    WHERE id = v_user_id;

    IF v_company_id IS NULL THEN
        RAISE EXCEPTION 'Perfil do colaborador ou empresa não encontrada.'
            USING ERRCODE = 'P0002';
    END IF;

    -- 3. Verificação real do PIN: confiança no primeiro uso (mesmo padrão já
    --    usado para dispositivo confiável) — a primeira batida cadastra o PIN,
    --    as seguintes exigem correspondência exata via hash bcrypt.
    IF v_stored_pin_hash IS NULL THEN
        UPDATE public.profiles
        SET pin_hash = crypt(p_pin, gen_salt('bf'))
        WHERE id = v_user_id;
    ELSIF crypt(p_pin, v_stored_pin_hash) != v_stored_pin_hash THEN
        RAISE EXCEPTION 'PIN incorreto.' USING ERRCODE = '28P01';
    END IF;

    -- 4. Gerar ID e Timestamp oficial do servidor
    v_new_id := gen_random_uuid();
    v_timestamp := NOW();

    -- 5. Buscar o hash da última batida registrada (encadeamento de blocos imutável)
    SELECT signature_hash INTO v_previous_hash
    FROM public.time_logs
    WHERE user_id = v_user_id
    ORDER BY timestamp DESC, created_at DESC
    LIMIT 1;

    IF v_previous_hash IS NULL OR v_previous_hash = '' THEN
        v_previous_hash := 'GENESIS_BLOCK_2026';
    END IF;

    -- 6. Montar payload canônico e computar hash SHA-256 no servidor (pgcrypto)
    v_raw_payload := v_new_id::text || '|' ||
                     v_user_id::text || '|' ||
                     p_type::text || '|' ||
                     to_char(v_timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' ||
                     COALESCE(p_latitude, 0)::text || '|' ||
                     COALESCE(p_longitude, 0)::text || '|' ||
                     COALESCE(p_device_info, 'DEV_DEFAULT') || '|' ||
                     v_previous_hash;

    v_signature_hash := encode(digest(v_raw_payload, 'sha256'), 'hex');

    -- 7. Inserir atomicamente na tabela de time_logs
    INSERT INTO public.time_logs (
        id,
        company_id,
        user_id,
        timestamp,
        type,
        latitude,
        longitude,
        device_info,
        previous_hash,
        signature_hash,
        created_at
    ) VALUES (
        v_new_id,
        v_company_id,
        v_user_id,
        v_timestamp,
        p_type,
        p_latitude,
        p_longitude,
        p_device_info,
        v_previous_hash,
        v_signature_hash,
        v_timestamp
    )
    RETURNING * INTO v_inserted_record;

    -- 8. Retornar registro assinado em JSON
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
        'alg', 'SHA-256-SERVER',
        'created_at', v_inserted_record.created_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP FUNCTION IF EXISTS public.register_and_sign_time_punch(time_log_type_enum, NUMERIC, NUMERIC, TEXT);

REVOKE ALL ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) TO authenticated;
