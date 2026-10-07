import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Button } from '../ui';

const STEPS = [
  { title: 'Cadastre a equipe', text: 'Adicione os colaboradores e convide cada um por e-mail para criar a própria senha.', cta: 'Cadastrar a equipe', to: '/colaboradores' },
  { title: 'Confira os dados da empresa', text: 'Razão social, CNPJ e o local de trabalho usado no registro de ponto.', cta: 'Abrir configurações', to: '/configuracoes' },
  { title: 'Faça o primeiro registro de ponto', text: 'Cada colaborador define o PIN e bate o primeiro ponto, no celular ou no computador.', cta: 'Registrar ponto', to: '/ponto' },
];

/** Guia de primeiros passos: aparece só enquanto a empresa não tem colaboradores ativos (painel vazio). */
export const GettingStartedCard: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Card
      className="border-accent shadow-xs"
      header={<span className="font-bold text-xs uppercase tracking-wider text-accent">Comece por aqui</span>}
    >
      <p className="text-sm text-ink-muted">Três passos para a sua empresa começar a usar o Grid RH. Os números do painel aparecem assim que houver equipe cadastrada.</p>
      <ol className="mt-4 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-col rounded border border-line p-4">
            <span className="font-mono text-xs text-ink-faint">Passo {i + 1}</span>
            <h3 className="mt-1 text-sm font-bold text-ink">{s.title}</h3>
            <p className="mt-1 flex-1 text-xs text-ink-muted">{s.text}</p>
            <Button size="sm" variant={i === 0 ? 'primary' : 'outline'} className="mt-3 self-start" onClick={() => navigate(s.to)}>
              {s.cta}
            </Button>
          </li>
        ))}
      </ol>
    </Card>
  );
};
