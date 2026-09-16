-- ==============================================================================
-- MIGRATION: 20260916000002_profiles_id_default.sql
-- Descrição: public.profiles.id não tinha DEFAULT, então todo INSERT sem "id"
--            explícito falhava com "null value in column id violates not-null
--            constraint". A Admissão Digital cria o candidato como pendente
--            (is_active=false) antes de ele ter uma conta em auth.users, então
--            precisa gerar um UUID próprio nesse momento. Quando o colaborador
--            eventualmente ganhar login (fora do escopo desta migração — ainda
--            não existe fluxo de convite), esse UUID pendente precisa ser
--            reconciliado com o auth.users.id real.
-- ==============================================================================

ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
