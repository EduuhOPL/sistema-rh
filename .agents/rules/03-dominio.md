---
description: Restrições de domínio do GridRH — CLT, Portaria 671, eSocial e LGPD. Ler antes de mexer em ponto, folha, AEJ, admissão ou auditoria.
activation: always_on
---

# Domínio do GridRH

Sistema de RH e ponto eletrônico brasileiro. Parte do código tem consequência trabalhista e fiscal.

## Nunca faça, mesmo que pareça uma melhoria

- **Não altere regra de cálculo** de jornada, hora extra, DSR, INSS, IRRF ou FGTS numa tarefa de UI.
  Se um refactor visual exigir tocar em `payrollCalculationService` ou `aejGeneratorService`, **pare e pergunte**.
- **Não enfraqueça a trilha de auditoria.** Todo acesso a dado pessoal e toda operação crítica continuam
  gerando registro com ator, IP e dispositivo.
- **Não remova nem contorne assinatura SHA-256 encadeada** das marcações de ponto.
- **Não exponha dado pessoal por padrão.** CPF, RG, data de nascimento e nome da mãe entram mascarados;
  revelar é ação explícita do usuário e vira registro de auditoria.
- **Papel de usuário vem do perfil no banco, com RLS.** Nunca infira papel a partir do texto do e-mail.
- **Nenhuma credencial de demonstração no build de produção.** Login sem senha e usuário pré-preenchido
  ficam atrás de `import.meta.env.DEV` ou de `VITE_DEMO_MODE`.

## Vocabulário do usuário

Escreva a interface na língua de quem opera, não na do sistema:

| Não escreva | Escreva |
|---|---|
| Gerar AEJ síncrono / assíncrono | Gerar agora / Gerar em segundo plano |
| CPF (Módulo 11) | CPF |
| Autenticação Supabase Auth | Login no sistema |
| 100% Matemático · Sem IA Externa · Zero Custo | (nada — é argumento interno) |

Razão social e CNPJ em documento fiscal vêm travados das Configurações da Empresa, nunca como campo livre.

## Estado atual conhecido

Sidebar já reorganizada em 6 domínios. Produto renomeado para **GridRH**.
`LoginScreen.tsx` já usa os tokens novos. As demais telas ainda não.
