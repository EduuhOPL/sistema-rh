import React from 'react';
import { Network, Edit3, LayoutGrid, Plus, Search, Sparkles } from 'lucide-react';

interface OrgChartHeaderProps {
  isRH: boolean;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  onResetLayout: () => void;
  onAddRoot: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

export const OrgChartHeader: React.FC<OrgChartHeaderProps> = ({
  isRH,
  isEditMode,
  onToggleEditMode,
  onResetLayout,
  onAddRoot,
  searchQuery,
  onSearchChange,
}) => (
  <>
    <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
          <span className="p-2 bg-app-raised text-ink-muted rounded-lg border border-line">
            <Network className="w-5 h-5 text-current" />
          </span>
          Organograma Canvas Livre (Estilo Figma & n8n)
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Canvas interativo com movimentação livre de nós e curvas SVG em tempo real.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
        {isRH && (
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
            <button
              onClick={onToggleEditMode}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                isEditMode
                  ? 'bg-accent text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditMode ? 'Modo Edição Livre' : 'Ativar Edição Livre'}</span>
            </button>

            <button
              onClick={onResetLayout}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-all flex items-center gap-1.5"
              title="Alinhar Nós Automaticamente"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-accent" />
              <span>Organizar Árvore</span>
            </button>

            {isEditMode && (
              <button
                onClick={onAddRoot}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Novo Colaborador</span>
              </button>
            )}
          </div>
        )}

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar colaborador ou cargo..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 focus:outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>
    </header>

    {isRH && isEditMode && (
      <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 text-blue-900 text-xs shadow-sm">
        <Sparkles className="w-5 h-5 text-accent flex-shrink-0 animate-pulse" />
        <div>
          <strong className="block text-blue-900 font-bold">Modo Canvas Livre com Curvas SVG Ativado</strong>
          Clique e arraste qualquer card para qualquer lugar no espaço do canvas. As linhas azuis continuarão
          conectadas em tempo real. Solte sobre outro colaborador para alterar o gestor.
        </div>
      </div>
    )}
  </>
);
