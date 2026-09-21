-- ==============================================================================
-- MIGRATION: 20260919000010_contact_requests.sql
-- Descricao: Contatos comerciais vindos da landing page. O formulario e PUBLICO (sem login)
--            e grava pela Edge Function public-contact (chave de servico, com limite por IP
--            e campo-isca contra robos). Ninguem le/altera pela API publica: so o dono da
--            plataforma COM MFA. O IP nunca e guardado em claro (so hash).
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.contact_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    company TEXT NOT NULL,
    employees_range TEXT NOT NULL,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'NOVO' CHECK (status IN ('NOVO', 'EM_CONTATO', 'CONVERTIDO', 'DESCARTADO')),
    consent_at TIMESTAMPTZ NOT NULL,
    ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_contact_requests_created ON public.contact_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_requests_ip ON public.contact_requests(ip_hash, created_at DESC);

ALTER TABLE public.contact_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contact_requests_owner_select" ON public.contact_requests;
DROP POLICY IF EXISTS "contact_requests_owner_update" ON public.contact_requests;
DROP POLICY IF EXISTS "contact_requests_owner_delete" ON public.contact_requests;
CREATE POLICY "contact_requests_owner_select" ON public.contact_requests FOR SELECT USING (public.is_platform_owner_mfa());
CREATE POLICY "contact_requests_owner_update" ON public.contact_requests FOR UPDATE
    USING (public.is_platform_owner_mfa()) WITH CHECK (public.is_platform_owner_mfa());
-- LGPD: o dono pode apagar o contato a pedido do titular
CREATE POLICY "contact_requests_owner_delete" ON public.contact_requests FOR DELETE USING (public.is_platform_owner_mfa());
-- Sem policy de INSERT: a gravacao publica so acontece pela Edge Function (service_role)

REVOKE ALL ON public.contact_requests FROM anon;
