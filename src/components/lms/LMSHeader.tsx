import React from 'react';
import { GraduationCap } from 'lucide-react';
import { LMSTab } from './types';

interface LMSHeaderProps {
  activeTab: LMSTab;
  onChange: (tab: LMSTab) => void;
  isRH: boolean;
}

export const LMSHeader: React.FC<LMSHeaderProps> = ({ activeTab, onChange, isRH }) => (
  <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
    <div>
      <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
        <span className="p-2 bg-app-raised text-ink-muted rounded-lg border border-line">
          <GraduationCap className="w-5 h-5 text-current" />
        </span>
        Módulo de Treinamentos & LMS (SCORM / xAPI)
      </h1>
      <p className="text-xs text-slate-500 mt-1">
        Plataforma corporativa com suporte a SCORM 1.2/2004, eventos xAPI (Tin Can) e mapeamento por competências.
      </p>
    </div>

    <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
      <button
        onClick={() => onChange('LEARNER')}
        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          activeTab === 'LEARNER' ? 'bg-accent text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
        }`}
      >
        Meus Treinamentos
      </button>

      <button
        onClick={() => onChange('COMPETENCIAS')}
        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          activeTab === 'COMPETENCIAS' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
        }`}
      >
        Relatório por Competências
      </button>

      {isRH && (
        <button
          onClick={() => onChange('RH_ADMIN')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
            activeTab === 'RH_ADMIN' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          Gestão do RH
        </button>
      )}
    </div>
  </header>
);
