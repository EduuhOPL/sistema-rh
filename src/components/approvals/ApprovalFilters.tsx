import React from 'react';
import { Search } from 'lucide-react';

interface ApprovalFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
}

export const ApprovalFilters: React.FC<ApprovalFiltersProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  typeFilter,
  onTypeFilterChange,
}) => (
  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-app-surface p-3 rounded-xl border border-line shadow-sm">
    <div className="relative w-full sm:w-80">
      <Search className="w-4 h-4 text-ink-faint absolute left-3 top-2.5" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar por colaborador, motivo ou cargo..."
        className="w-full bg-app-surface border border-line text-xs text-ink placeholder-ink-faint rounded pl-9 pr-3 py-1.5 focus:outline-none focus:border-accent"
      />
    </div>

    <div className="flex items-center gap-2 w-full sm:w-auto">
      <select
        value={statusFilter}
        onChange={(e) => onStatusFilterChange(e.target.value)}
        className="bg-app-surface border border-line text-xs text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent"
      >
        <option value="PENDING">Status: Pendentes</option>
        <option value="APPROVED">Status: Aprovados</option>
        <option value="REJECTED">Status: Recusados</option>
        <option value="ALL">Status: Todos</option>
      </select>

      <select
        value={typeFilter}
        onChange={(e) => onTypeFilterChange(e.target.value)}
        className="bg-app-surface border border-line text-xs text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent"
      >
        <option value="ALL">Todos os Motivos</option>
        <option value="ATESTADO_MEDICO">Atestado Médico</option>
        <option value="ESQUECIMENTO_PONTO">Esquecimento de Ponto</option>
        <option value="SOLICITACAO_FOLGA">Solicitação de Folga</option>
        <option value="ERRO_SISTEMA">Erro no App</option>
      </select>
    </div>
  </div>
);
