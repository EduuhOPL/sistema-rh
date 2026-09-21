-- ==============================================================================
-- MIGRATION: 20260919000005_mfa_enforcement.sql
-- Origem: PLANO_CORRECAO_PRONTIDAO_SAAS.md, item 1.9 (MFA).
--
-- RH_ADMIN (e o dono da plataforma, que tambem e RH_ADMIN) so exerce privilegios
-- com a sessao em aal2 (senha + TOTP confirmado). A tela ja exige o segundo fator
-- ao entrar; esta migracao faz o BANCO recusar tambem chamadas diretas a API feitas
-- com um token aal1 (senha roubada, sem o autenticador).
--
-- ATENCAO: aplicar SO DEPOIS de cadastrar o autenticador e entrar no app com o
-- codigo. Antes disso, o RH_ADMIN perde os privilegios no banco.
-- Recuperacao se perder o autenticador: Supabase > Authentication > Users >
-- (usuario) > remover o fator MFA.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.mfa_satisfied()
RETURNS BOOLEAN AS $$
    SELECT COALESCE(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'RH_ADMIN'
    ) AND public.mfa_satisfied();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND (role = 'GESTOR' OR (role = 'RH_ADMIN' AND public.mfa_satisfied()))
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- A "empresa ativa" do dono so vale com MFA confirmado
CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner AND public.mfa_satisfied()),
        (SELECT company_id FROM public.profiles WHERE id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Funcoes do dono da plataforma
CREATE OR REPLACE FUNCTION public.owner_list_companies()
RETURNS TABLE (id UUID, nome_fantasia TEXT, razao_social TEXT, cnpj TEXT, is_home BOOLEAN) AS $$
BEGIN
    IF NOT public.mfa_satisfied() OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND is_platform_owner) THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma (com MFA confirmado).' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
        SELECT c.id, c.nome_fantasia::text, c.razao_social::text, c.cnpj::text,
               c.id = (SELECT p.company_id FROM public.profiles p WHERE p.id = auth.uid())
        FROM public.companies c
        ORDER BY c.nome_fantasia;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.owner_set_active_company(p_company_id UUID)
RETURNS JSONB AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_email TEXT;
    v_home UUID;
    v_owner BOOLEAN;
    v_nome TEXT;
BEGIN
    IF NOT public.mfa_satisfied() THEN
        RAISE EXCEPTION 'Confirme o segundo fator (MFA) para trocar de empresa.' USING ERRCODE = '42501';
    END IF;

    SELECT email, company_id, is_platform_owner INTO v_email, v_home, v_owner
    FROM public.profiles WHERE id = v_uid;
    IF v_owner IS NOT TRUE THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma pode trocar de empresa.' USING ERRCODE = '42501';
    END IF;

    IF p_company_id IS NULL OR p_company_id = v_home THEN
        DELETE FROM public.platform_owner_context WHERE user_id = v_uid;
        RETURN jsonb_build_object('company_id', v_home);
    END IF;

    SELECT nome_fantasia INTO v_nome FROM public.companies WHERE id = p_company_id;
    IF v_nome IS NULL THEN
        RAISE EXCEPTION 'Empresa nao encontrada.' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.platform_owner_context (user_id, company_id) VALUES (v_uid, p_company_id)
    ON CONFLICT (user_id) DO UPDATE SET company_id = EXCLUDED.company_id, updated_at = NOW();

    INSERT INTO public.audit_logs (company_id, actor_id, actor_email, action_type, target_resource, details)
    VALUES (p_company_id, v_uid, v_email, 'LOGIN', 'Acesso do dono da plataforma',
            'O dono da plataforma passou a atuar nesta empresa.');

    RETURN jsonb_build_object('company_id', p_company_id, 'nome_fantasia', v_nome);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.provision_client_company(
    p_admin_email TEXT,
    p_razao_social VARCHAR(255),
    p_nome_fantasia VARCHAR(255),
    p_cnpj VARCHAR(18),
    p_admin_full_name VARCHAR(255),
    p_admin_cargo VARCHAR(100) DEFAULT 'Administrador de RH'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_caller_is_owner BOOLEAN;
    v_target_user_id UUID;
    v_new_company_id UUID;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
    END IF;

    SELECT is_platform_owner INTO v_caller_is_owner
    FROM public.profiles
    WHERE id = auth.uid();

    IF NOT public.mfa_satisfied() THEN
        RAISE EXCEPTION 'Confirme o segundo fator (MFA) para provisionar empresas.' USING ERRCODE = '42501';
    END IF;

    IF v_caller_is_owner IS NOT TRUE THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma pode provisionar novas empresas.' USING ERRCODE = '42501';
    END IF;

    SELECT id INTO v_target_user_id FROM auth.users WHERE email = p_admin_email;

    IF v_target_user_id IS NULL THEN
        RAISE EXCEPTION 'Nenhuma conta de autenticação encontrada para o e-mail %. Crie o usuário primeiro em Supabase > Authentication > Add User.', p_admin_email
            USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_target_user_id) THEN
        RAISE EXCEPTION 'Este usuário já possui um perfil e uma empresa associada.' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.companies (razao_social, nome_fantasia, cnpj)
    VALUES (p_razao_social, p_nome_fantasia, p_cnpj)
    RETURNING id INTO v_new_company_id;

    INSERT INTO public.profiles (id, company_id, full_name, email, role, cargo, departamento)
    VALUES (v_target_user_id, v_new_company_id, p_admin_full_name, p_admin_email, 'RH_ADMIN', p_admin_cargo, 'Recursos Humanos');

    RETURN jsonb_build_object(
        'company_id', v_new_company_id,
        'admin_user_id', v_target_user_id,
        'nome_fantasia', p_nome_fantasia
    );
END;
$$;
