-- ==============================================================================
-- MIGRATION: 20260924000001_inactive_profiles_blocked.sql
-- Achado da revisao do contrato: "desligar o acesso de quem deixa a empresa" nao existia.
-- O organograma so marcava profiles.is_active = FALSE, mas nada no banco olhava esse campo:
-- o ex-colaborador continuava logando e lendo o que ja lia. O candidato pendente da Admissao
-- Digital (is_active = FALSE, ja com login) tambem entrava antes de ser aprovado.
--
-- Agora perfil INATIVO nao tem empresa (current_user_company_id() = NULL, como no bloqueio por
-- inadimplencia) e deixa de ser gestor/RH nas funcoes de papel. O proprio perfil continua legivel
-- (policy id = auth.uid()) para a tela poder avisar "seu acesso foi encerrado".
-- O dono da plataforma nao e afetado (is_platform_owner).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'RH_ADMIN' AND is_active
    ) AND public.mfa_satisfied();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND is_active
          AND (role = 'GESTOR' OR (role = 'RH_ADMIN' AND public.mfa_satisfied()))
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID AS $$
    SELECT COALESCE(
        (SELECT c.company_id
           FROM public.platform_owner_context c
           JOIN public.profiles p ON p.id = c.user_id
          WHERE c.user_id = auth.uid() AND p.is_platform_owner AND public.mfa_satisfied()),
        (SELECT CASE WHEN p.is_platform_owner
                       OR (p.is_active AND NOT public.company_blocked_internal(p.company_id))
                     THEN p.company_id END
           FROM public.profiles p WHERE p.id = auth.uid() LIMIT 1)
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ------------------------------------------------------------------------------
-- Fila de desligados: separa "ex-colaborador" de "admissao pendente" (ambos is_active = FALSE).
-- deactivated_at preenchido = foi desligado; NULL + inativo = admissao aguardando validacao.
-- ------------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS deactivated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
GRANT SELECT (deactivated_at, deactivated_by) ON public.profiles TO authenticated;

CREATE OR REPLACE VIEW public.profiles_detail WITH (security_barrier = true) AS
SELECT
    p.id, p.company_id, p.full_name, p.email, p.role, p.cargo, p.departamento,
    p.gestor_id, p.data_admissao, p.is_platform_owner, p.is_active, p.created_at, p.updated_at,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.cpf END AS cpf,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.birth_date END AS birth_date,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.rg_number END AS rg_number,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.mother_name END AS mother_name,
    CASE WHEN p.id = auth.uid() OR public.is_admin_rh() THEN p.base_salary END AS base_salary,
    CASE WHEN p.id = auth.uid() OR public.is_manager_or_admin() THEN p.dependents_count END AS dependents_count,
    p.deactivated_at, p.deactivated_by
FROM public.profiles p
WHERE p.company_id = public.current_user_company_id() OR p.id = auth.uid();
