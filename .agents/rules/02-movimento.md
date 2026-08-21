---
description: Regras de animação e uso da biblioteca Motion no GridRH. Aplicar a qualquer componente React com animação, transição ou gesto.
activation: glob
globs: src/**/*.tsx
---

# Movimento no GridRH

Biblioteca: pacote `motion`, import de `motion/react`. O GridRH é ferramenta de trabalho operada
oito horas por dia — animação só entra quando **carrega informação**: continuidade, mudança de estado,
confirmação ou progresso. Enfeite não entra.

## Invioláveis

1. **Nada que tenha efeito legal se anima.** Hora de marcação do ponto, hash SHA-256 do comprovante,
   competência do AEJ e valor de holerite trocam **sem transição, sempre**. Interpolar esses números exibe
   por alguns quadros um valor que nunca existiu, e isso é inaceitável num sistema fiscalizável.

2. **Movimento reduzido não é opcional.** A raiz do app usa `<MotionConfig reducedMotion="user">`.
   Além do sistema operacional, o usuário precisa poder desligar movimento pela barra de acessibilidade
   que já existe (`AccessibilityControlBar`), junto de alto contraste e escala de fonte.

3. **Gesto nunca é o único caminho.** Tudo que se faz arrastando ou deslizando existe também como botão
   — requisito de teclado e leitor de tela.

4. **Toda duração entre 150 e 350 ms, com uma curva só:** `cubic-bezier(.2,.8,.2,1)`.
   Acima de 400 ms deixa de ser feedback e vira espera.

5. **Gesto destrutivo exige desfazer.** Deslizar para recusar um atestado só escreve no banco depois
   de uma janela de ~5 s com opção de desfazer.

## Bundle

Nunca importe de `motion/react` o componente `motion` completo no bundle inicial (34 kb).
Use `LazyMotion` + `m` (4,6 kb na primeira renderização) e carregue `domAnimation` (15 kb) sob demanda.
`domMax` (25 kb), necessário para `drag` e layout animations, só na rota que realmente usa arrastar.

## O que usar, e onde

| Padrão | Primitivo | Onde |
|---|---|---|
| Indicador que desliza entre itens | `layoutId` | rail e submenu do `AppLayout` |
| Abas com troca de conteúdo | `layoutId` + `AnimatePresence` | Aprovações, Folha, LMS, ATS |
| Segurar para confirmar | `useAnimate` + pointer events | aprovar admissão, emitir AEJ, fechar folha, recusar atestado |
| Avisos empilhados | `AnimatePresence` + `layout` | canal Supabase Realtime |
| Esqueleto que vira conteúdo | `AnimatePresence` | toda tela com query do Supabase |
| Bottom sheet | `AnimatePresence` + `drag="y"` | submenu e detalhe no mobile |
| Número que muda | `useSpring` | **só** KPI que mudou por push do servidor |
| Deslizar para aprovar | `drag="x"` | **só** mobile, **só** com desfazer |

## O que não usar

Cursor trail, cursor magnético, iOS pointer, ripple da Apple, magnetic filings, warp overlay,
confetti (exceto, no máximo, conclusão de trilha no LMS), scramble/typewriter/split/wavy/scatter text,
carrossel, ticker, scroll zoom, scroll velocity, 3D planes, curtains, hide-header on scroll.
São padrões de site de marketing. Se um deles parecer a solução, a resposta é não.

## Performance

`layout` força recálculo de layout a cada quadro. **Nunca** aplique `layout` ou `<Reorder>` a listas
longas — a tabela do Espelho de Ponto passa de 200 linhas num mês fechado. Anime o indicador, não a lista.
