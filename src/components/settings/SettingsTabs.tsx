import React from 'react';
import { Building2, Clock, Eye, Plug, ShieldCheck, Sliders } from 'lucide-react';
import { SettingsTab } from './types';

interface SettingsTabsProps {
  activeTab: SettingsTab;
  onChange: (tab: SettingsTab) => void;
}

const TABS: Array<{ id: SettingsTab; icon: React.ElementType; label: string }> = [
  { id: 'EMPRESA', icon: Building2, label: 'Empresa & Filiais' },
  { id: 'POLITICAS_PONTO', icon: Clock, label: 'Políticas de Ponto (Portaria 671)' },
  { id: 'PERMISSOES', icon: ShieldCheck, label: 'Permissões (RBAC) & Segurança' },
  { id: 'AUTOMACOES', icon: Sliders, label: 'Automações & Alertas' },
  { id: 'INTEGRACOES', icon: Plug, label: 'Integrações & API' },
  { id: 'ACESSIBILIDADE', icon: Eye, label: 'Acessibilidade (WCAG)' },
];

export const SettingsTabs: React.FC<SettingsTabsProps> = ({ activeTab, onChange }) => (
  <div className="bg-app-surface border border-line rounded-xl p-1.5 shadow-sm flex items-center gap-1 overflow-x-auto text-xs font-medium">
    {TABS.map(({ id, icon: Icon, label }) => (
      <button
        key={id}
        onClick={() => onChange(id)}
        className={`px-4 py-2 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
          activeTab === id ? 'bg-accent text-accent-on shadow-sm font-semibold' : 'text-ink-muted hover:bg-app-raised hover:text-ink'
        }`}
      >
        <Icon className="w-4 h-4" />
        <span>{label}</span>
      </button>
    ))}
  </div>
);
