import React from 'react';
import { Button } from '../ui/Button';
import { Palmtree, Plus } from 'lucide-react';

interface VacationHeaderProps {
  onRequestVacation: () => void;
}

export const VacationHeader: React.FC<VacationHeaderProps> = ({ onRequestVacation }) => (
  <header className="bg-app-surface border border-line rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
    <div className="space-y-1">
      <h1 className="text-xl sm:text-2xl font-semibold text-ink tracking-tight flex items-center gap-2.5">
        <span className="p-2 bg-accent-soft text-accent rounded-lg border border-accent/20">
          <Palmtree className="w-5 h-5" />
        </span>
        <span>Gestão de Férias & Ausências</span>
      </h1>
      <p className="text-xs text-ink-muted font-normal">
        Controle de períodos aquisitivos, linha do tempo da equipe e conformidade com a CLT brasileira (Art. 134 e 143).
      </p>
    </div>

    <Button variant="primary" size="md" onClick={onRequestVacation} className="font-semibold flex items-center gap-2 shadow-sm">
      <Plus className="w-4 h-4" />
      <span>Solicitar Férias</span>
    </Button>
  </header>
);
