-- ==============================================================================
-- MIGRATION: 20260826000002_secure_server_ponto_signing.sql
-- Descrição: Função segura no PostgreSQL (RPC) para registro e assinatura 
--            criptográfica imutável de ponto no servidor (Portaria 671 MTP / REP-P).
--            Garante timestamp de servidor e encadeamento seguro (não-repúdio).
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.register_and_sign_time_punch(
    p_type time_log_type_enum,
    p_latitude NUMERIC DEFAULT 0,
    p_longitude NUMERIC DEFAULT 0,
    p_device_info TEXT DEFAULT 'WEB_BROWSER'
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_company_id UUID;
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

    -- 2. Obter company_id do usuário ativo
    SELECT company_id INTO v_company_id
    FROM public.profiles
    WHERE id = v_user_id;

    IF v_company_id IS NULL THEN
        RAISE EXCEPTION 'Perfil do colaborador ou empresa não encontrada.'
            USING ERRCODE = 'P0002';
    END IF;

    -- 3. Gerar ID e Timestamp oficial do servidor
    v_new_id := gen_random_uuid();
    v_timestamp := NOW();

    -- 4. Buscar o hash da última batida registrada (encadeamento de blocos imutável)
    SELECT signature_hash INTO v_previous_hash
    FROM public.time_logs
    WHERE user_id = v_user_id
    ORDER BY timestamp DESC, created_at DESC
    LIMIT 1;

    IF v_previous_hash IS NULL OR v_previous_hash = '' THEN
        v_previous_hash := 'GENESIS_BLOCK_2026';
    END IF;

    -- 5. Montar payload canônico e computar hash SHA-256 no servidor (pgcrypto)
    v_raw_payload := v_new_id::text || '|' || 
                     v_user_id::text || '|' || 
                     p_type::text || '|' || 
                     to_char(v_timestamp AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') || '|' || 
                     COALESCE(p_latitude, 0)::text || '|' || 
                     COALESCE(p_longitude, 0)::text || '|' || 
                     COALESCE(p_device_info, 'DEV_DEFAULT') || '|' || 
                     v_previous_hash;

    v_signature_hash := encode(digest(v_raw_payload, 'sha256'), 'hex');

    -- 6. Inserir atomicamente na tabela de time_logs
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

    -- 7. Retornar registro assinado em JSON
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

REVOKE ALL ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, NUMERIC, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, NUMERIC, NUMERIC, TEXT) TO authenticated;
