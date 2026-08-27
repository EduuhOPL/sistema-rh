import React from 'react';
import { Building2, FileSpreadsheet, Calendar, Clock } from 'lucide-react';
import { IntegrationsTabId } from './types';

interface IntegrationsTabsNavProps {
  activeTab: IntegrationsTabId;
  onChange: (tab: IntegrationsTabId) => void;
}

const TABS: { id: IntegrationsTabId; label: string; icon: React.ReactNode }[] = [
  { id: 'esocial', label: 'eSocial Oficial', icon: <Building2 className="w-3.5 h-3.5" /> },
  { id: 'erp', label: 'ERPs & Folha', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
  { id: 'calendar', label: 'Google & Outlook', icon: <Calendar className="w-3.5 h-3.5" /> },
  { id: 'afd', label: 'Importador AFD', icon: <Clock className="w-3.5 h-3.5" /> },
];

export const IntegrationsTabsNav: React.FC<IntegrationsTabsNavProps> = ({ activeTab, onChange }) => (
  <div className="flex flex-wrap gap-2 border-b border-line pb-3">
    {TABS.map((tab) => (
      <button
        key={tab.id}
        onClick={() => onChange(tab.id)}
        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
          activeTab === tab.id ? 'bg-accent text-accent-on shadow-sm' : 'bg-app-raised text-ink-muted hover:text-ink'
        }`}
      >
        {tab.icon}
        <span>{tab.label}</span>
      </button>
    ))}
  </div>
);
