import React from 'react';
import { EmployeeProfileSummary } from './types';

interface EmployeeSelectorPanelProps {
  currentUserId?: string;
  selectedEmployeeId: string;
  onSelectEmployee: (id: string) => void;
  employeesList: EmployeeProfileSummary[];
  employeeSearchQuery: string;
  onSearchChange: (q: string) => void;
}

export const EmployeeSelectorPanel: React.FC<EmployeeSelectorPanelProps> = ({
  currentUserId,
  selectedEmployeeId,
  onSelectEmployee,
  employeesList,
  employeeSearchQuery,
  onSearchChange,
}) => (
  <div className="bg-nav-bg border border-nav-line rounded-xl p-5 shadow-sm text-nav-text space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-accent bg-accent-soft px-2.5 py-1 rounded border border-accent/20">
          Gestão de Espelho de Ponto (Portaria 671/MTP)
        </span>
        <h2 className="text-base font-bold mt-2 flex items-center gap-2 text-white">
          <svg className="w-5 h-5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          Painel de Supervisão e Auditoria de Ponto
        </h2>
        <p className="text-xs text-nav-text mt-1">
          Selecione qualquer colaborador da organização para inspecionar, auditar ou tratar inconsistências.
        </p>
      </div>

      {selectedEmployeeId && selectedEmployeeId !== currentUserId && (
        <button
          onClick={() => onSelectEmployee(currentUserId || '')}
          className="text-xs font-semibold text-accent hover:text-white bg-nav-active hover:bg-nav-active/80 border border-nav-line px-3 py-1.5 rounded transition-all flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>✕ Limpar seleção</span>
        </button>
      )}
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-nav-text">
          Filtrar Colaborador por Nome, CPF ou Matrícula:
        </label>
        <div className="relative">
          <input
            type="text"
            value={employeeSearchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Digite o nome, CPF ou cargo..."
            className="w-full bg-nav-active border border-nav-line rounded px-3 py-2 text-xs text-white placeholder-nav-group focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-nav-text">
          Ou selecione diretamente na listagem ({employeesList.length} colaboradores):
        </label>
        <select
          value={selectedEmployeeId || ''}
          onChange={(e) => onSelectEmployee(e.target.value)}
          className="w-full bg-nav-active border border-nav-line rounded px-3 py-2 text-xs text-white font-medium focus:outline-none focus:border-accent cursor-pointer"
        >
          <option value="">-- Meu Próprio Espelho de Ponto --</option>
          {employeesList.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.fullName} ({emp.cargo} • {emp.departamento})
            </option>
          ))}
        </select>
      </div>
    </div>
  </div>
);
