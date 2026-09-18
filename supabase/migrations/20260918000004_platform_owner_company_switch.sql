-- ==============================================================================
-- MIGRATION: 20260918000004_platform_owner_company_switch.sql
-- Descrição: Permite ao dono da plataforma (is_platform_owner) atuar dentro de
--            qualquer empresa cliente. Toda RLS do sistema ancora em
--            current_user_company_id(); para o dono, essa funcao passa a
--            devolver a "empresa ativa" escolhida (tabela de contexto). Assim
--            nenhuma policy precisa mudar. O papel (RH_ADMIN) e o mesmo em
--            qualquer empresa.
--            Rastreabilidade: cada troca gera evento na auditoria da empresa
--            alvo e, pelos triggers, toda escrita do dono aparece la com o
--            e-mail dele.
--
--            BLINDAGEM (pre-requisito): profiles_update_policy deixava
--            QUALQUER gestor/RH_ADMIN alterar is_platform_owner e role de
--            qualquer perfil da empresa (inclusive o proprio). Com troca de
--            empresa isso viraria tomada de controle entre clientes. O
--            trigger guard_profile_privileges fecha isso.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.platform_owner_context (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.platform_owner_context ENABLE ROW LEVEL SECURITY;  -- sem policies: so via funcoes

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner),
        (SELECT company_id FROM public.profiles WHERE id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- O perfil do proprio usuario continua legivel mesmo atuando em outra empresa
DROP POLICY IF EXISTS "profiles_self_select_policy" ON public.profiles;
CREATE POLICY "profiles_self_select_policy" ON public.profiles FOR SELECT USING (id = auth.uid());

-- Auditoria: company_id passa a vir da empresa ativa (o cliente nao precisa enviar)
ALTER TABLE public.audit_logs ALTER COLUMN company_id SET DEFAULT public.current_user_company_id();

CREATE OR REPLACE FUNCTION public.owner_list_companies()
RETURNS TABLE (id UUID, nome_fantasia TEXT, razao_social TEXT, cnpj TEXT, is_home BOOLEAN) AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND is_platform_owner) THEN
        RAISE EXCEPTION 'Apenas o dono da plataforma.' USING ERRCODE = '42501';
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

REVOKE ALL ON FUNCTION public.owner_list_companies() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.owner_set_active_company(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.owner_list_companies() TO authenticated;
GRANT EXECUTE ON FUNCTION public.owner_set_active_company(UUID) TO authenticated;

-- BLINDAGEM de privilegios em profiles
CREATE OR REPLACE FUNCTION public.guard_profile_privileges()
RETURNS TRIGGER AS $$
DECLARE
    v_is_owner BOOLEAN;
BEGIN
    IF auth.uid() IS NULL THEN
        RETURN NEW;  -- SQL Editor / service role
    END IF;

    SELECT COALESCE(is_platform_owner, FALSE) INTO v_is_owner FROM public.profiles WHERE id = auth.uid();

    IF TG_OP = 'INSERT' THEN
        IF NEW.is_platform_owner THEN
            RAISE EXCEPTION 'Nao e permitido criar dono de plataforma pela aplicacao.' USING ERRCODE = '42501';
        END IF;
        IF NEW.role = 'RH_ADMIN' AND NOT (public.is_admin_rh() OR v_is_owner) THEN
            RAISE EXCEPTION 'Apenas RH_ADMIN pode criar outro RH_ADMIN.' USING ERRCODE = '42501';
        END IF;
    ELSE
        IF NEW.is_platform_owner IS DISTINCT FROM OLD.is_platform_owner THEN
            RAISE EXCEPTION 'Nao e permitido alterar dono de plataforma pela aplicacao.' USING ERRCODE = '42501';
        END IF;
        IF NEW.company_id IS DISTINCT FROM OLD.company_id THEN
            RAISE EXCEPTION 'Nao e permitido mover perfil entre empresas.' USING ERRCODE = '42501';
        END IF;
        IF NEW.role IS DISTINCT FROM OLD.role THEN
            IF NOT (public.is_admin_rh() OR v_is_owner) THEN
                RAISE EXCEPTION 'Apenas RH_ADMIN pode alterar papeis.' USING ERRCODE = '42501';
            END IF;
            IF NEW.id = auth.uid() THEN
                RAISE EXCEPTION 'Voce nao pode alterar o proprio papel.' USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_guard_profile_privileges ON public.profiles;
CREATE TRIGGER trg_guard_profile_privileges BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileges();
