-- ==============================================================================
-- MIGRATION: 20260919000002_profile_sensitive_columns.sql
-- Origem: PLANO_CORRECAO_PRONTIDAO_SAAS.md, item 1.5.
--
-- Problema: profiles_tenant_policy deixava QUALQUER colaborador ler a linha
--           inteira de qualquer colega da empresa: CPF, salario, data de
--           nascimento, RG, nome da mae, dependentes e o hash do PIN.
--
-- 1) pin_hash sai de profiles e vai para user_pins (sem policy alguma: so as
--    funcoes SECURITY DEFINER leem).
-- 2) As colunas sensiveis deixam de ser legiveis na tabela base (GRANT por
--    coluna). Nome, cargo, departamento, gestor etc. continuam legiveis, entao
--    organograma e "embeds" de nome seguem funcionando.
-- 3) A view profiles_detail devolve as mesmas colunas da empresa, mas com as
--    sensiveis preenchidas SO para o proprio usuario ou gestor/RH_ADMIN
--    (NULL para os demais). As telas de RH leem a view.
-- ==============================================================================

-- 1) PIN ------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_pins (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    pin_hash TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.user_pins ENABLE ROW LEVEL SECURITY;  -- sem policies
REVOKE ALL ON public.user_pins FROM anon, authenticated;

INSERT INTO public.user_pins (user_id, pin_hash)
SELECT id, pin_hash FROM public.profiles WHERE pin_hash IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;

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
        device_info, previous_hash, signature_hash, created_at
    ) VALUES (
        v_new_id, v_company_id, v_user_id, v_timestamp, p_type, p_latitude, p_longitude,
        p_device_info, v_previous_hash, v_signature_hash, v_timestamp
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
        'alg', 'SHA-256-SERVER',
        'created_at', v_inserted_record.created_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

REVOKE ALL ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_and_sign_time_punch(time_log_type_enum, TEXT, NUMERIC, NUMERIC, TEXT) TO authenticated;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS pin_hash;

-- 2) Colunas sensiveis: sem SELECT direto na tabela base ---------------------------
REVOKE SELECT ON public.profiles FROM anon, authenticated;
DO $$
DECLARE cols TEXT;
BEGIN
    SELECT string_agg(quote_ident(column_name), ', ') INTO cols
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles'
      AND column_name NOT IN ('cpf', 'birth_date', 'rg_number', 'mother_name', 'base_salary', 'dependents_count');
    EXECUTE format('GRANT SELECT (%s) ON public.profiles TO authenticated', cols);
END $$;

-- 3) View com mascara por linha -----------------------------------------------------
-- Roda com os privilegios do dono (ignora RLS da base), por isso o filtro de empresa
-- e a mascara estao escritos aqui.
DROP VIEW IF EXISTS public.profiles_detail;
CREATE VIEW public.profiles_detail WITH (security_barrier = true) AS
SELECT
    p.id, p.company_id, p.full_name, p.email, p.role, p.cargo, p.departamento,
    p.gestor_id, p.data_admissao, p.is_platform_owner, p.is_active, p.created_at, p.updated_at,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.cpf END AS cpf,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.birth_date END AS birth_date,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.rg_number END AS rg_number,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.mother_name END AS mother_name,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.base_salary END AS base_salary,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.dependents_count END AS dependents_count
FROM public.profiles p
WHERE p.company_id = public.current_user_company_id() OR p.id = auth.uid();

REVOKE ALL ON public.profiles_detail FROM PUBLIC, anon;
GRANT SELECT ON public.profiles_detail TO authenticated;
