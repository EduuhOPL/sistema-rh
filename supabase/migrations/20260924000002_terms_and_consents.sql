-- ==============================================================================
-- MIGRATION: 20260924000002_terms_and_consents.sql
-- Peso juridico da minuta do contrato:
--  1) terms_acceptances: aceite eletronico VERSIONADO dos Termos de Uso e da Politica de Privacidade
--     (quem, qual versao, quando, hash do IP). Antes nao havia registro nenhum.
--  2) user_consents: consentimento para biometria facial e geolocalizacao gravado NO SERVIDOR
--     (antes o facial ficava so no localStorage do navegador: nao auditavel e some ao trocar de maquina).
-- Ambos sao registros de acrescimo (append-only): ninguem altera nem apaga, so o RPC insere.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.terms_acceptances (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    version TEXT NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    ip_hash TEXT,
    user_agent TEXT
);
CREATE INDEX IF NOT EXISTS idx_terms_acceptances_user ON public.terms_acceptances(user_id, version);

CREATE TABLE IF NOT EXISTS public.user_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL CHECK (purpose IN ('FACIAL', 'GEOLOCATION')),
    granted BOOLEAN NOT NULL,
    version TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
    ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_user_consents_user ON public.user_consents(user_id, purpose, created_at DESC);

ALTER TABLE public.terms_acceptances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.terms_acceptances FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.user_consents FROM authenticated, anon;

-- cada um le o proprio; o RH da empresa (com MFA) le os da empresa (prova do aceite); o dono le todos
DROP POLICY IF EXISTS "terms_acceptances_select" ON public.terms_acceptances;
CREATE POLICY "terms_acceptances_select" ON public.terms_acceptances FOR SELECT
    USING (user_id = auth.uid()
           OR (company_id = public.current_user_company_id() AND public.is_admin_rh())
           OR public.is_platform_owner_mfa());
DROP POLICY IF EXISTS "user_consents_select" ON public.user_consents;
CREATE POLICY "user_consents_select" ON public.user_consents FOR SELECT
    USING (user_id = auth.uid()
           OR (company_id = public.current_user_company_id() AND public.is_admin_rh())
           OR public.is_platform_owner_mfa());

CREATE OR REPLACE FUNCTION public.request_ip_hash()
RETURNS TEXT AS $$
    SELECT CASE WHEN ip IS NULL OR ip = '' THEN NULL
                ELSE encode(sha256(convert_to('grid-rh|' || ip, 'UTF8')), 'hex') END
    FROM (SELECT trim(split_part(COALESCE(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1)) AS ip) t;
$$ LANGUAGE sql STABLE;

-- Aceite dos Termos/Politica. Idempotente por (usuario, versao).
CREATE OR REPLACE FUNCTION public.accept_terms(p_version TEXT)
RETURNS VOID AS $$
DECLARE v_company UUID;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501'; END IF;
    IF p_version IS NULL OR length(trim(p_version)) = 0 THEN RAISE EXCEPTION 'Versao invalida.' USING ERRCODE = '22023'; END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RAISE EXCEPTION 'Perfil nao encontrado.' USING ERRCODE = 'P0002'; END IF;
    IF EXISTS (SELECT 1 FROM public.terms_acceptances WHERE user_id = auth.uid() AND version = p_version) THEN RETURN; END IF;
    INSERT INTO public.terms_acceptances (user_id, company_id, version, ip_hash, user_agent)
    VALUES (auth.uid(), v_company, p_version, public.request_ip_hash(),
            left(COALESCE(current_setting('request.headers', true)::json ->> 'user-agent', ''), 300));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.my_terms_accepted(p_version TEXT)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (SELECT 1 FROM public.terms_acceptances WHERE user_id = auth.uid() AND version = p_version);
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Consentimento (concedido ou recusado): cada mudanca vira uma nova linha.
CREATE OR REPLACE FUNCTION public.record_consent(p_purpose TEXT, p_granted BOOLEAN, p_version TEXT)
RETURNS VOID AS $$
DECLARE v_company UUID;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501'; END IF;
    IF p_purpose NOT IN ('FACIAL', 'GEOLOCATION') THEN RAISE EXCEPTION 'Finalidade invalida.' USING ERRCODE = '22023'; END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RAISE EXCEPTION 'Perfil nao encontrado.' USING ERRCODE = 'P0002'; END IF;
    INSERT INTO public.user_consents (user_id, company_id, purpose, granted, version, ip_hash)
    VALUES (auth.uid(), v_company, p_purpose, p_granted, p_version, public.request_ip_hash());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Ultimo estado de cada finalidade do usuario logado: [{purpose, granted, version, created_at}]
CREATE OR REPLACE FUNCTION public.my_consents()
RETURNS TABLE (purpose TEXT, granted BOOLEAN, version TEXT, created_at TIMESTAMPTZ) AS $$
    SELECT DISTINCT ON (c.purpose) c.purpose, c.granted, c.version, c.created_at
    FROM public.user_consents c WHERE c.user_id = auth.uid()
    ORDER BY c.purpose, c.created_at DESC;
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.accept_terms(TEXT), public.my_terms_accepted(TEXT),
    public.record_consent(TEXT, BOOLEAN, TEXT), public.my_consents(), public.request_ip_hash() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_terms(TEXT), public.my_terms_accepted(TEXT),
    public.record_consent(TEXT, BOOLEAN, TEXT), public.my_consents() TO authenticated;
