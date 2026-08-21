---
description: Design system do GridRH — tokens, tema claro único, tipografia e densidade. Vale para todo arquivo em src/.
activation: always_on
---

# Design system do GridRH

Projeto React 18 + Vite + TypeScript + **Tailwind 3.4.19** + Supabase + Zustand + TanStack Query.
Direção visual: **B · Sinal**, tema claro único.

## Regras invioláveis

1. **Nunca use hex literal em classe.** Nada de `bg-[#2563EB]`, `text-[#10B981]`, `bg-[#1E1B4B]`.
   Use as classes semânticas do `tailwind.config.js`. Se faltar uma cor, ela entra no config primeiro.

2. **Não existe tema escuro.** Nenhuma variante `dark:` pode ser criada. O enum `AppTheme` é
   `'light' | 'high-contrast'` — o `high-contrast` é recurso de acessibilidade WCAG e **deve ser preservado**.

3. **Só existem classes do Tailwind v3.** Estas não existem na 3.4.19 e não geram CSS nenhum:
   `shadow-xs`, `shadow-2xs`, `backdrop-blur-xs`, `py-4.5`, `py-0.2`, `scrollbar-thin`.
   Se encontrar alguma, corrija para o equivalente v3 (`shadow-sm`, `backdrop-blur-sm`, `py-4`, `py-0.5`).

4. **Cor é semântica, não decoração.**
   - `ok` — regular, aprovado, dentro do limite
   - `warn` — pendência, prazo se aproximando
   - `crit` — violação de limite legal, ação necessária
   - `accent` — ação primária, link e item ativo, e nada além disso
   Ícone decorativo herda `currentColor`. Não aplique `text-blue-400`, `text-emerald-400`,
   `text-purple-400`, `text-pink-400` a ícone de menu ou de cabeçalho.

5. **Mono só para dado que se alinha em coluna** — hora, CPF, CNPJ, valor, matrícula, hash, IP.
   Rótulo, título, cabeçalho de grupo e texto de interface são `font-sans`.
   Toda coluna numérica de tabela leva `tabular-nums`.

## Tokens

| Papel | Classe | Hex |
|---|---|---|
| Fundo da aplicação | `bg-app-bg` | `#EEF1F6` |
| Card, painel, topbar | `bg-app-surface` | `#FFFFFF` |
| Superfície elevada | `bg-app-raised` | `#F6F8FB` |
| Superfície rebaixada | `bg-app-sunk` | `#E7EBF3` |
| Divisória | `border-line` | `#DCE2EC` |
| Divisória forte | `border-line-strong` | `#C2CBDB` |
| Texto principal | `text-ink` | `#111725` |
| Texto de apoio | `text-ink-muted` | `#586479` |
| Texto fraco | `text-ink-faint` | `#7C879B` |
| Ação primária | `bg-accent` | `#3A56D4` |
| Ação primária hover | `bg-accent-hover` | `#2C44B4` |
| Estado selecionado | `bg-accent-soft` | `#E7EAFB` |
| Texto sobre ação | `text-accent-on` | `#FFFFFF` |
| Positivo | `text-ok` / `bg-ok-soft` | `#0E6B4D` / `#E3F3EC` |
| Atenção | `text-warn` / `bg-warn-soft` | `#8A5300` / `#FBF0DE` |
| Crítico | `text-crit` / `bg-crit-soft` | `#A32A26` / `#FAEAE9` |
| Fundo da navegação | `bg-nav-bg` | `#141B26` |
| Texto da navegação | `text-nav-text` | `#A4B0C4` |
| Item ativo do rail | `bg-nav-active` / `text-nav-active-text` | `#1F2A3D` / `#9FB2FF` |

Tipografia: `font-sans` = **Archivo**, `font-mono` = **JetBrains Mono**.
Raio: `rounded` 10px · `rounded-sm` 7px · `rounded-2xl` 14px.
Densidade: linha de tabela **38px**, padding de card **18px**, gap entre blocos **16px**, item de menu **38px**.

## Componentes

Antes de escrever markup novo, use os componentes de `src/components/ui/`:
`Card`, `Button`, `Badge`, `Input`, `Modal`, `PageHeader`, `StatTile`, `DataTable`, `EmptyState`.
Se o que você precisa não existe lá, **crie o componente em `ui/` e use** — não copie markup solto na tela.

## Navegação

A navegação é **rail de 6 ícones + submenu contextual**, não uma lista de 24 itens.
`TAB_DOMAIN: Record<ActiveTab, DomainId>` é a fonte única: dela derivam o breadcrumb e o destaque do rail.
Rótulos do rail: `Estratégia`, `Ponto`, `DP`, `Carreira`, `Gente`, `Governança`.
Badge de pendência é **só o número** — nunca duas linhas, nunca a palavra "PENDENTES".
