-- ==============================================================================
-- MIGRATION: 20260902000001_hr_documents_storage.sql
-- Descrição: Bucket de Storage para upload real de documentos do Prontuário
--            Digital e da Admissão (CNH/RG). Nenhuma das duas telas tinha
--            upload de arquivo de verdade até agora — Prontuário Digital só
--            listava linhas de `documents` já existentes, e o Onboarding
--            descartava a foto da CNH depois de ler o código de barras.
--            Bucket privado: acesso via signed URL, nunca URL pública.
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES ('hr-documents', 'hr-documents', false)
ON CONFLICT (id) DO NOTHING;

-- Convenção de caminho: {company_id}/{user_id}/{arquivo}. O primeiro segmento
-- do caminho é comparado à empresa do usuário autenticado — mesmo padrão de
-- isolamento por tenant já usado nas policies de `public.documents` etc.
DROP POLICY IF EXISTS "hr_documents_tenant_select" ON storage.objects;
CREATE POLICY "hr_documents_tenant_select" ON storage.objects FOR SELECT
    USING (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
    );

DROP POLICY IF EXISTS "hr_documents_tenant_insert" ON storage.objects;
CREATE POLICY "hr_documents_tenant_insert" ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
    );

DROP POLICY IF EXISTS "hr_documents_tenant_delete" ON storage.objects;
CREATE POLICY "hr_documents_tenant_delete" ON storage.objects FOR DELETE
    USING (
        bucket_id = 'hr-documents'
        AND (storage.foldername(name))[1] = (public.current_user_company_id())::text
    );
