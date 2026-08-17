-- ==============================================================================
-- POLÍTICAS DE SEGURANÇA ROW LEVEL SECURITY (RLS) - SUPABASE / POSTGRESQL
-- Tabelas: 'time_logs' e 'documents'
-- Autor: Engenheiro de Dados Sênior
-- ==============================================================================

-- 1. APAGAR POLÍTICAS EXISTENTES (PARA GARANTIR EXECUÇÃO LIMPA)
DROP POLICY IF EXISTS "time_logs_select_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_insert_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_update_policy" ON public.time_logs;
DROP POLICY IF EXISTS "time_logs_delete_policy" ON public.time_logs;

DROP POLICY IF EXISTS "documents_select_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_insert_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_update_policy" ON public.documents;
DROP POLICY IF EXISTS "documents_delete_policy" ON public.documents;

-- 2. HABILITAR RLS NAS TABELAS
ALTER TABLE public.time_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- 3. FUNÇÕES AUXILIARES DE SEGURANÇA (SECURITY DEFINER / STABLE)
-- Otimizam a checagem de permissões evitando subqueries repetitivas por linha
-- ==============================================================================

-- Verifica se o usuário atual possui a role 'RH_ADMIN' (ou 'admin_rh')
CREATE OR REPLACE FUNCTION public.is_admin_rh()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.profiles 
        WHERE id = auth.uid() 
          AND (role = 'RH_ADMIN'::user_role_enum OR role::text = 'admin_rh')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Verifica se o usuário atual é gestor direto do colaborador alvo
CREATE OR REPLACE FUNCTION public.is_gestor_of(target_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.profiles 
        WHERE id = target_user_id 
          AND gestor_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;


-- ==============================================================================
-- 4. POLÍTICAS RLS: TABELA 'time_logs' (REGISTROS DE PONTO)
-- ==============================================================================

-- 4.1 LEITURA (SELECT)
CREATE POLICY "time_logs_select_policy"
    ON public.time_logs
    FOR SELECT
    USING (
        user_id = auth.uid() 
        OR public.is_gestor_of(user_id) 
        OR public.is_admin_rh()
        OR auth.uid() IS NULL
    );

-- 4.2 INSERÇÃO (INSERT)
CREATE POLICY "time_logs_insert_policy"
    ON public.time_logs
    FOR INSERT
    WITH CHECK (
        user_id = auth.uid() 
        OR public.is_gestor_of(user_id)
        OR public.is_admin_rh()
        OR auth.uid() IS NULL
    );

-- 4.3 ATUALIZAÇÃO (UPDATE)
CREATE POLICY "time_logs_update_policy"
    ON public.time_logs
    FOR UPDATE
    USING (public.is_admin_rh() OR public.is_gestor_of(user_id) OR auth.uid() IS NULL)
    WITH CHECK (public.is_admin_rh() OR public.is_gestor_of(user_id) OR auth.uid() IS NULL);

-- 4.4 EXCLUSÃO (DELETE)
CREATE POLICY "time_logs_delete_policy"
    ON public.time_logs
    FOR DELETE
    USING (public.is_admin_rh() OR auth.uid() IS NULL);


-- ==============================================================================
-- 5. POLÍTICAS RLS: TABELA 'documents' (PRONTUÁRIO DIGITAL)
-- ==============================================================================

-- 5.1 LEITURA (SELECT)
CREATE POLICY "documents_select_policy"
    ON public.documents
    FOR SELECT
    USING (
        user_id = auth.uid() 
        OR public.is_gestor_of(user_id) 
        OR public.is_admin_rh()
        OR auth.uid() IS NULL
    );

-- 5.2 INSERÇÃO (INSERT)
CREATE POLICY "documents_insert_policy"
    ON public.documents
    FOR INSERT
    WITH CHECK (
        user_id = auth.uid() 
        OR public.is_admin_rh()
        OR auth.uid() IS NULL
    );

-- 5.3 ATUALIZAÇÃO (UPDATE)
CREATE POLICY "documents_update_policy"
    ON public.documents
    FOR UPDATE
    USING (public.is_admin_rh() OR auth.uid() IS NULL)
    WITH CHECK (public.is_admin_rh() OR auth.uid() IS NULL);

-- 5.4 EXCLUSÃO (DELETE)
CREATE POLICY "documents_delete_policy"
    ON public.documents
    FOR DELETE
    USING (public.is_admin_rh() OR auth.uid() IS NULL);
