# Plano de correção: prontidão para vender o Grid RH

Data da auditoria: 2026-09-18. Origem: auditoria de prontidão SaaS (leitura do repositório + consultas de leitura com a chave anon em produção).

**Veredito:** piloto fechado com 1–3 clientes só depois dos itens da Fase 1. Venda em escala só depois da Fase 2.

**Regra de ouro:** aplicar tudo primeiro num projeto Supabase de **staging**. Cada policy que aperta o acesso pode quebrar uma tela. Só depois de o teste de isolamento (item 1.10) passar, aplicar em produção.

> Status da verificação: os itens marcados **[lido no código]** ainda não foram confirmados no banco de produção, porque isso exige uma conta de teste autenticada ou o resultado de `select * from pg_policies`. O item 1.1 foi confirmado em produção com a chave anon.

---

## Fase 1: antes do primeiro cliente

### 1.1 Funções executáveis por qualquer visitante (confirmado em produção)
- **Problema:** `audit_time_log_chain(uuid)` e `is_device_trusted(uuid, text)` respondem sem login (`200`). A primeira lista as batidas de ponto de qualquer usuário cujo UUID se conheça ([20260826000003_enforce_time_log_hash_chain_trigger.sql:101](supabase/migrations/20260826000003_enforce_time_log_hash_chain_trigger.sql)).
- **Correção (nova migração):**
```sql
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
```
- Em `audit_time_log_chain`, exigir `p_user_id = auth.uid() OR is_manager_or_admin()`, na mesma empresa.
- Antes de aplicar: ver se o portal do candidato usa alguma função sem login. Se usar, dar `GRANT` explícito a `anon` só nela.
- Esforço: P.

### 1.2 Desligar o cadastro público (confirmado em produção)
- **Problema:** `disable_signup: false`. Qualquer pessoa cria conta com a chave anon.
- **Correção:** Supabase → Authentication → Sign In / Up → desligar *Allow new users to sign up*. O dono cria usuários por convite ou pela Admin API.
- Esforço: P.

### 1.3 Folha e dados de RH visíveis a qualquer colaborador da empresa [lido no código]
- **Problema:** as policies `FOR ALL` só por empresa em `payslips`, `payslip_items`, `payroll_runs`, `benefits_catalog`, `job_openings`, `candidate_applications` e `esocial_events` ([20260826000001_fix_rls_anonymous_bypass.sql:64-80](supabase/migrations/20260826000001_fix_rls_anonymous_bypass.sql), [20260909000001_payroll_persistence_policies.sql](supabase/migrations/20260909000001_payroll_persistence_policies.sql)).
- **Correção:** apagar essas policies e recriar separadas:
  - Holerite: leitura por `user_id = auth.uid() OR is_admin_rh()`; escrita só `is_admin_rh()`, com `WITH CHECK`.
  - `payroll_runs`, `esocial_events`: só RH_ADMIN.
  - `job_openings`, `candidate_applications`, `benefits_catalog`: leitura conforme o fluxo da tela; escrita só gestão/RH.
- Modelo a copiar: `documents` em [20260909000003_tighten_rls_owner_or_admin.sql](supabase/migrations/20260909000003_tighten_rls_owner_or_admin.sql).
- Esforço: M.

### 1.4 Ponto: forjar e apagar batidas [lido no código]
- **Problema:** `time_logs_tenant_policy` é `FOR ALL` por empresa ([20260826000001:52](supabase/migrations/20260826000001_fix_rls_anonymous_bypass.sql)). O trigger só cobre `INSERT` e `UPDATE` ([20260826000003:94](supabase/migrations/20260826000003_enforce_time_log_hash_chain_trigger.sql)), então `DELETE` passa. Um `INSERT` direto contorna o PIN. `time_adjustments` permite aprovar o próprio ajuste.
- **Correção:**
```sql
DROP POLICY time_logs_tenant_policy ON public.time_logs;
CREATE POLICY time_logs_select ON public.time_logs FOR SELECT
  USING (company_id = current_user_company_id() AND (user_id = auth.uid() OR is_manager_or_admin()));
REVOKE INSERT, UPDATE, DELETE ON public.time_logs FROM authenticated;
```
- O registro passa a entrar só pelo RPC `register_and_sign_time_punch` (`SECURITY DEFINER`).
- **Antes de aplicar:** buscar no código qualquer `insert`/`update` direto em `time_logs` (por exemplo, a importação AFD). Se existir, mover para RPC.
- `time_adjustments`: inserir só o próprio colaborador; aprovar só gestor ou RH, nunca o próprio pedido.
- Esforço: M.

### 1.5 CPF, salário e hash do PIN legíveis por colegas [lido no código]
- **Problema:** `profiles_tenant_policy` é `SELECT` por empresa, sem restrição de coluna ([20260826000001:45](supabase/migrations/20260826000001_fix_rls_anonymous_bypass.sql)). A tabela tem `cpf`, `base_salary` e `pin_hash`.
- **Correção:**
  - Mover `pin_hash` para `user_pins(user_id, pin_hash)`, sem nenhuma policy; só o RPC lê.
  - Criar a view `profiles_public` (nome, cargo, departamento, gestor) para consulta entre colegas, e restringir a tabela base a `id = auth.uid() OR is_manager_or_admin()`. Alternativa: `REVOKE SELECT` e `GRANT SELECT (colunas)` só das não sensíveis.
- Ajustar as telas que leem `profiles` (organograma, seletor de colaboradores, folha).
- Esforço: M.

### 1.6 Storage de documentos [lido no código]
- **Problema:** as policies do bucket `hr-documents` checam só a empresa. Qualquer colaborador lê e apaga CNH, RG e atestados de qualquer colega ([20260902000001:18-37](supabase/migrations/20260902000001_hr_documents_storage.sql)).
- **Correção:** nas policies de `SELECT`, `INSERT` e `DELETE`, acrescentar:
```sql
AND ((storage.foldername(name))[2] = auth.uid()::text OR public.is_manager_or_admin())
```
- Conferir se os arquivos já enviados seguem o padrão `{company}/{user}/arquivo`.
- Esforço: P.

### 1.7 Edge Functions sem checar quem chama [lido no código]
- **`process-background-jobs`** ([index.ts:36-110](supabase/functions/process-background-jobs/index.ts)): usa service_role e aceita `job_id` e `company_id` do corpo, sem validar o chamador. Correção: validar JWT com `auth.getUser()` (como o `esocial-gateway` em [index.ts:51-94](supabase/functions/esocial-gateway/index.ts)), tirar `company_id` do token e recusar job de outra empresa. Se o worker roda por agendamento, exigir um segredo compartilhado no cabeçalho.
- **`send-notification-email`** ([index.ts:22-60](supabase/functions/send-notification-email/index.ts)): sem autenticação e com `to` arbitrário, é um relé de phishing na sua conta Resend. Correção: exigir JWT e papel; aceitar só destinatário que seja e-mail de usuário da mesma empresa.
- **CORS:** trocar `*` pela origem do app nas três funções.
- Esforço: P–M.

### 1.8 Promessas falsas e documentos legais
- **Problema:** o login promete "todo acesso a dado pessoal registrado, com ator, IP e dispositivo" ([LoginScreen.tsx:157](src/components/LoginScreen.tsx)). Não há coluna de IP, e leituras não são registradas. Também não existem termos de uso nem política de privacidade.
- **Correção:**
  - Trocar o texto para "trilha de auditoria das alterações".
  - Publicar termos de uso e política de privacidade, linkados no login e no rodapé.
  - Preparar o contrato de operador (DPA) e descrever no contrato o acesso do dono da plataforma aos dados dos clientes. Isso é com o seu jurídico.
- Esforço: M.

### 1.9 MFA e monitoramento
- **MFA (TOTP) obrigatório** para RH_ADMIN e para o dono da plataforma, que acessa todos os clientes: `supabase.auth.mfa` e checagem do nível `aal2` nas rotas de administração.
- **Sentry** (ou equivalente) no `main.tsx` e no [logger](src/lib/observability/logger.ts), com alerta por e-mail. Hoje o [apm.ts](src/lib/observability/apm.ts) só escreve no console.
- Tela de definir nova senha (`updateUser`) para fechar o fluxo de recuperação ([LoginScreen.tsx:67](src/components/LoginScreen.tsx)).
- Conferir os limites de tentativa de login do Supabase Auth. O limite do cliente é contornável.
- Esforço: M.

### 1.10 Teste de isolamento (obrigatório antes de aplicar em produção)
- Escrever um teste automatizado com duas empresas (A e B) e usuários COLABORADOR, GESTOR e RH_ADMIN em cada uma.
- Casos que precisam **falhar**: colaborador lê holerite alheio; escreve ou apaga `time_logs` alheio; lê `cpf`/`base_salary`/`pin_hash` alheios; baixa documento de colega; aprova o próprio ajuste; usuário da empresa A lê qualquer dado da B; visitante chama funções sem login.
- Casos que precisam **funcionar**: cada papel usa as telas normais.
- Esforço: M.

### 1.11 Backup e alinhamento repositório × banco
- Confirmar no painel do Supabase o plano, o PITR e os backups. Fazer **um restore de teste** e anotar o resultado.
- Reescrever [DISASTER_RECOVERY_E_BACKUP.md](DISASTER_RECOVERY_E_BACKUP.md) com o que é verdade. Hoje afirma RPO < 1 min, RTO < 15 min, réplica entre regiões e WORM, sem evidência.
- Rodar no SQL Editor `select * from pg_policies where schemaname in ('public','storage')` e comparar com as migrações. As migrações não criam policy para `evaluations`, `pdi_goals`, `trainings`, `user_trainings` e `training_modules`, mas o `schema.sql:775-781` cria. Corrigir para que as migrações sejam a fonte da verdade e apertar essas policies por papel.
- Verificar se `base_salary` de perfis reais foi preenchido com valores padrão pela migração `20260827000001`.
- Esforço: P–M.

---

## Fase 2: antes de vender em escala

| # | Item | Esforço |
|---|---|---|
| 2.1 | Auditoria à prova de forja: `REVOKE INSERT ON audit_logs FROM authenticated`, gravar só por trigger/RPC, trigger que bloqueia `UPDATE`/`DELETE` | P–M |
| 2.2 | Registrar leitura de dados sensíveis (salário, holerite, documentos) por RPC que loga | M |
| 2.3 | LGPD operacional: exportação dos dados do titular, exclusão/anonimização sob pedido, política de retenção | G |
| 2.4 | Acesso do dono da plataforma: motivo e prazo por sessão, registro de leituras, descrição no contrato | M |
| 2.5 | Cobrança e planos: hoje não existem. Definir gateway, webhook com assinatura verificada, inadimplência e limites por plano no servidor | G |
| 2.6 | Staging separado, deploy real pela Vercel, migrações no pipeline, `npm audit` sem `\|\| true`, processo de rollback | M |
| 2.7 | Onboarding automático: convite por e-mail em vez de criar usuário à mão no painel | M |
| 2.8 | Paginação e índices nas listagens (`select('*')` sem `limit`; teto de 1000 linhas por consulta) | M |
| 2.9 | Corrigir os 2 erros não capturados na suíte de testes (`asyncQueueService.test.ts`) | P |

## Fase 3: depois

- Restringir CORS de vez e remover `mockData.ts` do LMS, que não é usado.
- Substituir os dois `catch {}` sem ação ([HoldToConfirm.tsx:64](src/components/ui/HoldToConfirm.tsx), [esocialIntegrationService.ts:331](src/services/esocialIntegrationService.ts)).
- Página de status, canal de suporte e documentação para clientes.
- Revisão de acessibilidade e responsividade.

---

## Ordem de execução

1. Staging: itens 1.1 a 1.6 em uma migração + item 1.2 + teste 1.10 passando.
2. Itens 1.7 e 1.9.
3. Itens 1.8 e 1.11 antes de assinar o primeiro contrato.
4. Aplicar em produção e refazer a auditoria com contas de teste (COLABORADOR de duas empresas e um RH_ADMIN) para confirmar os itens marcados como "lido no código".

## Pendências para fechar a auditoria

- Duas contas de teste (COLABORADOR de empresas diferentes e um RH_ADMIN), ou o resultado de `pg_policies` e de `information_schema.role_routine_grants`.
- Acesso ao painel do Vercel e do Supabase para conferir variáveis de ambiente, PITR e backups.
- Não testei as Edge Functions em produção (enviariam e-mail real e alterariam a fila).
