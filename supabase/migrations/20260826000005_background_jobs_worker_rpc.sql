-- ==============================================================================
-- MIGRATION: 20260826000005_background_jobs_worker_rpc.sql
-- Descrição: RPCs para consumo seguro de filas assíncronas (concorrência SKIP LOCKED)
--            e atualização atômica de progresso/resultados pelo worker.
-- ==============================================================================

-- 1. Função para reivindicar de forma atômica o próximo job pendente da fila
--
-- Isolamento multi-tenant: chamadas com o service_role (o worker de confiança,
-- via Edge Function) podem operar sobre qualquer empresa, inclusive varrendo
-- todas ao informar p_company_id = NULL. Qualquer outra chamada (role
-- 'authenticated', isto é, um usuário comum invocando a RPC diretamente) é
-- SEMPRE restrita à própria empresa do usuário — o parâmetro p_company_id é
-- ignorado nesse caso, para que não seja possível reivindicar/ler jobs
-- (ex: relatórios de folha de pagamento) de outra empresa informando um
-- company_id arbitrário.
CREATE OR REPLACE FUNCTION public.claim_next_background_job(
    p_company_id UUID DEFAULT NULL
)
RETURNS SETOF public.background_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_job public.background_jobs%ROWTYPE;
    v_scoped_company_id UUID;
BEGIN
    IF auth.role() = 'service_role' THEN
        v_scoped_company_id := p_company_id;
    ELSE
        IF auth.uid() IS NULL THEN
            RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
        END IF;

        SELECT company_id INTO v_scoped_company_id
        FROM public.profiles
        WHERE id = auth.uid();

        IF v_scoped_company_id IS NULL THEN
            RAISE EXCEPTION 'Perfil ou empresa do usuário não encontrados.' USING ERRCODE = 'P0002';
        END IF;
    END IF;

    SELECT *
    INTO v_job
    FROM public.background_jobs
    WHERE status = 'QUEUED'
      AND (v_scoped_company_id IS NULL OR company_id = v_scoped_company_id)
    ORDER BY priority DESC, created_at ASC
    LIMIT 1
    FOR UPDATE SKIP LOCKED;

    IF FOUND THEN
        UPDATE public.background_jobs
        SET status = 'PROCESSING',
            started_at = NOW(),
            attempts = attempts + 1,
            updated_at = NOW()
        WHERE id = v_job.id
        RETURNING * INTO v_job;

        RETURN NEXT v_job;
    END IF;

    RETURN;
END;
$$;

-- 2. Função para atualizar progresso, status ou resultado de um job em execução
--
-- Mesma regra de isolamento: fora do service_role, só é possível atualizar um
-- job que pertença à própria empresa do usuário autenticado — evita que um
-- usuário adultere resultado/artifact_url/status de jobs de outra empresa.
CREATE OR REPLACE FUNCTION public.update_job_progress(
    p_job_id UUID,
    p_progress_percent INTEGER,
    p_status job_status_enum DEFAULT 'PROCESSING',
    p_result JSONB DEFAULT NULL,
    p_artifact_url TEXT DEFAULT NULL,
    p_error_message TEXT DEFAULT NULL
)
RETURNS public.background_jobs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_job public.background_jobs%ROWTYPE;
    v_caller_company_id UUID;
BEGIN
    IF auth.role() <> 'service_role' THEN
        IF auth.uid() IS NULL THEN
            RAISE EXCEPTION 'Acesso não autenticado.' USING ERRCODE = '42501';
        END IF;

        SELECT company_id INTO v_caller_company_id
        FROM public.profiles
        WHERE id = auth.uid();

        IF NOT EXISTS (
            SELECT 1 FROM public.background_jobs
            WHERE id = p_job_id AND company_id = v_caller_company_id
        ) THEN
            RAISE EXCEPTION 'Job % não encontrado ou não pertence à empresa do usuário.', p_job_id
                USING ERRCODE = '42501';
        END IF;
    END IF;

    UPDATE public.background_jobs
    SET progress_percent = COALESCE(p_progress_percent, progress_percent),
        status = p_status,
        result = COALESCE(p_result, result),
        artifact_url = COALESCE(p_artifact_url, artifact_url),
        error_message = p_error_message,
        completed_at = CASE WHEN p_status IN ('COMPLETED', 'FAILED', 'CANCELLED') THEN NOW() ELSE completed_at END,
        updated_at = NOW()
    WHERE id = p_job_id
    RETURNING * INTO v_job;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Job ID % não encontrado.', p_job_id;
    END IF;

    RETURN v_job;
END;
$$;

-- Concessão de permissões
GRANT EXECUTE ON FUNCTION public.claim_next_background_job(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_job_progress(UUID, INTEGER, job_status_enum, JSONB, TEXT, TEXT) TO authenticated, service_role;
