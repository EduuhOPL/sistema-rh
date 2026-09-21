-- ==============================================================================
-- MIGRATION: 20260919000009_owner_companies.sql
-- Descricao: Aba "Empresas" do dono da plataforma.
--   - owner_companies_detail(): lista completa (cadastro, admin de RH, colaboradores, assinatura).
--   - owner_update_company(): edita o cadastro de qualquer empresa (so dono COM MFA).
--   - is_valid_cnpj(): validacao dos digitos verificadores tambem no servidor.
--   - Remove provision_client_company: exigia criar o usuario a mao no painel do Supabase.
--     A criacao agora e feita pela Edge Function owner-companies (cria usuario + empresa + perfil).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_valid_cnpj(p_cnpj TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    d TEXT := regexp_replace(COALESCE(p_cnpj, ''), '\D', '', 'g');
    w1 INT[] := ARRAY[5,4,3,2,9,8,7,6,5,4,3,2];
    w2 INT[] := ARRAY[6,5,4,3,2,9,8,7,6,5,4,3,2];
    s INT; i INT; dv1 INT; dv2 INT;
BEGIN
    IF length(d) <> 14 OR d ~ '^(\d)\1{13}$' THEN RETURN FALSE; END IF;

    s := 0;
    FOR i IN 1..12 LOOP s := s + substr(d, i, 1)::int * w1[i]; END LOOP;
    dv1 := CASE WHEN s % 11 < 2 THEN 0 ELSE 11 - s % 11 END;

    s := 0;
    FOR i IN 1..13 LOOP s := s + substr(d, i, 1)::int * w2[i]; END LOOP;
    dv2 := CASE WHEN s % 11 < 2 THEN 0 ELSE 11 - s % 11 END;

    RETURN dv1 = substr(d, 13, 1)::int AND dv2 = substr(d, 14, 1)::int;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.owner_companies_detail()
RETURNS TABLE (
    id UUID, razao_social TEXT, nome_fantasia TEXT, cnpj TEXT, inscricao_estadual TEXT,
    created_at TIMESTAMPTZ, is_home BOOLEAN,
    admin_name TEXT, admin_email TEXT, employees INTEGER,
    sub_status TEXT, is_exempt BOOLEAN, blocked BOOLEAN, monthly_price_cents INTEGER
) AS $$
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.razao_social::text, c.nome_fantasia::text, c.cnpj::text, c.inscricao_estadual::text,
               c.created_at,
               c.id = (SELECT p.company_id FROM public.profiles p WHERE p.id = auth.uid()),
               adm.full_name::text, adm.email::text,
               public.active_employee_count(c.id),
               sub.status, COALESCE(sub.is_exempt, FALSE), public.company_blocked_internal(c.id),
               public.compute_monthly_price_cents(public.active_employee_count(c.id), c.id)
        FROM public.companies c
        LEFT JOIN public.subscriptions sub ON sub.company_id = c.id
        LEFT JOIN LATERAL (
            SELECT p.full_name, p.email FROM public.profiles p
            WHERE p.company_id = c.id AND p.role = 'RH_ADMIN' AND NOT p.is_platform_owner AND p.is_active
            ORDER BY p.created_at LIMIT 1
        ) adm ON TRUE
        ORDER BY c.created_at DESC;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.owner_update_company(
    p_company_id UUID,
    p_razao_social TEXT,
    p_nome_fantasia TEXT,
    p_cnpj TEXT,
    p_inscricao_estadual TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_cnpj TEXT := regexp_replace(COALESCE(p_cnpj, ''), '\D', '', 'g');
    v_formatted TEXT;
    v_owner_id UUID := auth.uid();
    v_owner_email TEXT;
BEGIN
    IF NOT public.is_platform_owner_mfa() THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA).' USING ERRCODE = '42501';
    END IF;
    IF btrim(COALESCE(p_razao_social, '')) = '' OR btrim(COALESCE(p_nome_fantasia, '')) = '' THEN
        RAISE EXCEPTION 'Razao social e nome fantasia sao obrigatorios.' USING ERRCODE = '22023';
    END IF;
    IF NOT public.is_valid_cnpj(v_cnpj) THEN
        RAISE EXCEPTION 'CNPJ invalido.' USING ERRCODE = '22023';
    END IF;

    v_formatted := substr(v_cnpj,1,2) || '.' || substr(v_cnpj,3,3) || '.' || substr(v_cnpj,6,3) || '/' || substr(v_cnpj,9,4) || '-' || substr(v_cnpj,13,2);

    BEGIN
        UPDATE public.companies
        SET razao_social = btrim(p_razao_social), nome_fantasia = btrim(p_nome_fantasia),
            cnpj = v_formatted, inscricao_estadual = NULLIF(btrim(COALESCE(p_inscricao_estadual, '')), ''),
            updated_at = NOW()
        WHERE id = p_company_id;
    EXCEPTION WHEN unique_violation THEN
        RAISE EXCEPTION 'Ja existe outra empresa com este CNPJ.' USING ERRCODE = '23505';
    END;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002';
    END IF;

    SELECT email INTO v_owner_email FROM public.profiles WHERE id = v_owner_id;
    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details, is_platform_support)
    VALUES (p_company_id, v_owner_id, COALESCE(v_owner_email, 'dono'), 'UPDATE', 'Cadastro da empresa',
            'Cadastro alterado pelo dono da plataforma.', TRUE);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Substituida pela Edge Function owner-companies
DROP FUNCTION IF EXISTS public.provision_client_company(TEXT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR);

REVOKE ALL ON FUNCTION public.is_valid_cnpj(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_companies_detail() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.owner_update_company(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_valid_cnpj(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_companies_detail() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_update_company(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;
