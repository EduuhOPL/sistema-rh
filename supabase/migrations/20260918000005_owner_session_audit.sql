-- ==============================================================================
-- MIGRATION: 20260918000005_owner_session_audit.sql
-- Descrição: Eventos de auditoria gerados pelo dono da plataforma enquanto atua
--            numa empresa cliente passam a ser MARCADOS (is_platform_support)
--            em vez de misturados aos eventos da propria equipe do cliente.
--            NADA deixa de ser gravado: a tela de auditoria os agrupa no filtro
--            "Suporte da plataforma" e avisa quantos existem.
-- ==============================================================================

ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS is_platform_support BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION public.audit_mark_owner_session()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM public.platform_owner_context c
          JOIN public.profiles p ON p.id = c.user_id
         WHERE c.user_id = NEW.actor_id AND p.is_platform_owner AND c.company_id = NEW.company_id
    ) THEN
        NEW.is_platform_support := TRUE;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trg_audit_mark_owner_session ON public.audit_logs;
CREATE TRIGGER trg_audit_mark_owner_session BEFORE INSERT ON public.audit_logs
    FOR EACH ROW EXECUTE FUNCTION public.audit_mark_owner_session();

-- Eventos de acesso ja gravados antes desta migracao
UPDATE public.audit_logs SET is_platform_support = TRUE
WHERE target_resource = 'Acesso do dono da plataforma';
