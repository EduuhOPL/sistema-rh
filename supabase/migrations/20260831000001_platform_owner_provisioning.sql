-- ==============================================================================
-- MIGRATION: 20260831000001_platform_owner_provisioning.sql
-- Descrição: Introduz o conceito de "dono da plataforma" (is_platform_owner)
--            e a função de provisionamento de novas empresas clientes.
--            Modelo: o dono cria a conta de autenticação do admin da empresa
--            cliente pelo painel do Supabase, depois preenche os dados da
--            empresa nesta função, que cria a empresa e o profile atomicamente.
-- ==============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_platform_owner BOOLEAN NOT NULL DEFAULT FALSE;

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

REVOKE ALL ON FUNCTION public.provision_client_company(TEXT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.provision_client_company(TEXT, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR) TO authenticated;
