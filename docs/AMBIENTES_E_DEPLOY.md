# Ambientes, migrações e deploy

Este documento descreve como o Grid RH passa de código a produção. Tudo aqui é o que a
pipeline (`.github/workflows/ci-cd.yml`) realmente faz. Passos marcados com **(você)** dependem
de configuração em painéis externos, que só o dono da conta consegue fazer.

## Ambientes

| Ambiente | Branch | Banco (Supabase) | Frontend (Vercel) |
|---|---|---|---|
| Staging | `develop` | projeto separado de staging | deploy de prévia (Preview) |
| Produção | `main` | projeto de produção | `--prod` |

Regra: **nunca teste migração nova direto na produção.** Ela roda antes em staging, com o teste de
isolamento, e só depois sobe na `main`.

## Pipeline (resumo)

1. **Qualidade** (todo push/PR): TypeScript, testes, `schema.sql` espelha as migrações, build.
2. **Segurança**: `npm audit` das dependências de produção **bloqueia** em severidade alta/crítica;
   as de desenvolvimento só avisam. Também falha se houver token JWT commitado.
3. **Staging** (`develop`): aplica as migrações pendentes, roda `supabase/tests/isolation.sql` e publica a prévia.
4. **Produção** (`main`, exige aprovação manual no ambiente `production`): lista e aplica as migrações
   pendentes, roda o teste de isolamento (não grava nada) e publica com `vercel deploy --prod`.

Passos sem o segredo correspondente **não rodam e avisam** (`::warning::`), em vez de fingir sucesso.

## Migrações

- Arquivos em `supabase/migrations/AAAAMMDDNNNNNN_nome.sql`, aplicados em ordem.
- `scripts/db-migrate.mjs` registra o que já foi aplicado na tabela `public.applied_migrations` e **nunca reaplica**.
  Cada migração roda numa transação: se falhar, nada dela é gravado.
- Toda migração nova precisa ser espelhada em `schema.sql` (o bloco cita o nome do arquivo). A pipeline barra se faltar.
- Mudou segurança (policy, função, grant)? Estenda `supabase/tests/isolation.sql`.
- Correção de migração já aplicada: **crie uma nova** (não edite a antiga em produção).

Comandos locais (com `DATABASE_URL` da conexão Postgres do projeto):

```bash
node scripts/db-migrate.mjs --dry-run   # lista pendentes
node scripts/db-migrate.mjs             # aplica pendentes
node scripts/run-isolation-test.mjs     # teste de isolamento (espera "OK: todos os N testes passaram")
```

## Configuração inicial (você)

### 1. Criar o staging
1. Supabase → *New project* (ex.: `gridrh-staging`).
2. Rode `schema.sql` inteiro no SQL Editor do staging (ele já reflete todas as migrações).
3. Marque tudo como aplicado, sem executar: `DATABASE_URL=<staging> node scripts/db-migrate.mjs --baseline`.
4. Em *Authentication → Providers*, deixe o cadastro público desligado. Crie um usuário RH de teste.

### 2. Produção: baseline (uma vez)
A produção recebeu as migrações à mão, então o runner precisa saber disso antes de assumir:
- GitHub → *Actions* → **CI/CD - Grid RH** → *Run workflow* → marque **baseline_production**, **ou**
- local: `DATABASE_URL=<produção> node scripts/db-migrate.mjs --baseline`.

### 3. Segredos e ambientes no GitHub
*Settings → Environments*: crie `staging` e `production`. Em `production`, ative **Required reviewers**
(você): assim nada vai a produção sem sua aprovação.

*Settings → Secrets and variables → Actions* (por ambiente):

| Segredo | Onde obter |
|---|---|
| `STAGING_DATABASE_URL` / `PRODUCTION_DATABASE_URL` | Supabase → Project Settings → Database → Connection string (URI, modo *Session*) |
| `VERCEL_TOKEN` | Vercel → Account Settings → Tokens |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | arquivo `.vercel/project.json` do projeto (após `vercel link`) |

### 4. Variáveis do frontend na Vercel
Em *Project → Settings → Environment Variables*:
- **Production**: `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` do projeto de produção.
- **Preview**: as mesmas variáveis, mas do projeto de **staging**. É isso que separa os ambientes.
- Opcional: `VITE_SENTRY_DSN` (Sentry), `VITE_APP_ENV` (`staging`/`production`).

### 5. Edge Functions
Deploy separado por projeto: `npx supabase functions deploy <nome> --project-ref <ref>`.
Secrets das funções: `ALLOWED_ORIGINS` (URLs do app), `WORKER_SECRET` (se houver agendador), `RESEND_API_KEY`.

## Rollback

- **Frontend**: Vercel → *Deployments* → deploy anterior → *Promote to Production* (instantâneo), ou `vercel rollback`.
- **Banco**: não se desfaz migração; corrige-se com uma migração nova (*forward fix*). Para desastre de dados, use o
  PITR/backup do Supabase (confirme o plano e faça um restore de teste; ver `DISASTER_RECOVERY_E_BACKUP.md`).
- **Edge Function**: reimplante a versão anterior do código (`git checkout <commit> -- supabase/functions/<nome>` e deploy).
