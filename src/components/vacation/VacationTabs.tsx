import React from 'react';
import { Calendar, ShieldAlert, Sun } from 'lucide-react';
import { VacationTab } from './types';

interface VacationTabsProps {
  activeTab: VacationTab;
  onChange: (tab: VacationTab) => void;
  showRiskTab: boolean;
}

export const VacationTabs: React.FC<VacationTabsProps> = ({ activeTab, onChange, showRiskTab }) => (
  <div className="bg-app-surface border border-line rounded-xl p-1.5 shadow-sm flex items-center gap-1 overflow-x-auto text-xs font-medium">
    <button
      onClick={() => onChange('MINHAS_FERIAS')}
      className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
        activeTab === 'MINHAS_FERIAS' ? 'bg-accent text-accent-on shadow-sm font-semibold' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
      }`}
    >
      <Sun className="w-4 h-4 text-warn" />
      <span>Minhas Férias</span>
    </button>

    <button
      onClick={() => onChange('CALENDARIO_EQUIPE')}
      className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
        activeTab === 'CALENDARIO_EQUIPE' ? 'bg-accent text-accent-on shadow-sm font-semibold' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
      }`}
    >
      <Calendar className="w-4 h-4 text-accent" />
      <span>Calendário & Gantt da Equipe</span>
    </button>

    {showRiskTab && (
      <button
        onClick={() => onChange('GESTAO_RISCOS')}
        className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
          activeTab === 'GESTAO_RISCOS' ? 'bg-accent text-accent-on shadow-sm font-semibold' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
        }`}
      >
        <ShieldAlert className="w-4 h-4 text-crit" />
        <span>Gestão de Riscos & Aprovações (RH / DP)</span>
      </button>
    )}
  </div>
);
