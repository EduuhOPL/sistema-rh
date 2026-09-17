import React from 'react';
import { Card } from '../ui/Card';
import { Plug } from 'lucide-react';

export const IntegrationsTab: React.FC = () => (
  <div className="space-y-6">
    <Card className="p-6 space-y-3">
      <div className="pb-4 border-b border-line">
        <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
          <Plug className="w-4 h-4 text-accent" />
          <span>Integrações com Sistemas de Folha e Comunicação</span>
        </h2>
      </div>
      <p className="text-xs text-ink-muted">
        Conectores com ERPs de folha, calendários e leitura de AFD ficam em{' '}
        <span className="font-semibold text-ink">Governança &amp; Integrações → Integrações &amp; Ecossistema</span>.
        Não há ainda um sistema de chaves de API pública para integrações de terceiros.
      </p>
    </Card>
  </div>
);
