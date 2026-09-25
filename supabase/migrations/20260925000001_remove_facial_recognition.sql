-- ==============================================================================
-- Remove o reconhecimento facial do produto (nao e usado no ponto e nao sera oferecido).
--  - apaga a coluna companies.require_facial_recognition (nenhum codigo a le mais);
--  - record_consent passa a aceitar so GEOLOCATION. Registros antigos de FACIAL em
--    user_consents ficam como estao (tabela append-only; a CHECK nao e alterada).
-- ==============================================================================
ALTER TABLE public.companies DROP COLUMN IF EXISTS require_facial_recognition;

CREATE OR REPLACE FUNCTION public.record_consent(p_purpose TEXT, p_granted BOOLEAN, p_version TEXT)
RETURNS VOID AS $$
DECLARE v_company UUID;
BEGIN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Acesso nao autenticado.' USING ERRCODE = '42501'; END IF;
    IF p_purpose <> 'GEOLOCATION' THEN RAISE EXCEPTION 'Finalidade invalida.' USING ERRCODE = '22023'; END IF;
    SELECT company_id INTO v_company FROM public.profiles WHERE id = auth.uid();
    IF v_company IS NULL THEN RAISE EXCEPTION 'Perfil nao encontrado.' USING ERRCODE = 'P0002'; END IF;
    INSERT INTO public.user_consents (user_id, company_id, purpose, granted, version, ip_hash)
    VALUES (auth.uid(), v_company, p_purpose, p_granted, p_version, public.request_ip_hash());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
