import React from 'react';
import { TimesheetPDFExporter } from '../espelho/TimesheetPDFExporter';
import { UserProfile } from '../../context/AuthContext';
import { DayTimesheet } from './types';
import { MONTH_NAMES } from './constants';

interface TimesheetHeaderProps {
  employeeProfile: UserProfile | null;
  selectedYear: number;
  onYearChange: (year: number) => void;
  selectedMonth: number;
  onMonthChange: (month: number) => void;
  timesheetData: DayTimesheet[];
}

export const TimesheetHeader: React.FC<TimesheetHeaderProps> = ({
  employeeProfile,
  selectedYear,
  onYearChange,
  selectedMonth,
  onMonthChange,
  timesheetData,
}) => (
  <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
    <div>
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
          <svg className="w-6 h-6 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          Espelho de Ponto {employeeProfile?.fullName ? `- ${employeeProfile.fullName}` : 'Individual'}
        </h1>
      </div>
      <p className="text-xs text-slate-500 mt-1">
        Cargo: <strong className="text-slate-700">{employeeProfile?.cargo || 'Colaborador'}</strong> |
        Departamento: <strong className="text-slate-700">{employeeProfile?.departamento || 'Geral'}</strong>
      </p>
    </div>

    {/* Seletor de Mês/Ano & PDF Exporter */}
    <div className="flex flex-wrap items-center gap-3">
      {employeeProfile && (
        <TimesheetPDFExporter
          employee={employeeProfile}
          monthYear={`${MONTH_NAMES[selectedMonth]}/${selectedYear}`}
          logs={timesheetData.map((d) => ({
            date: d.date,
            entrada: d.entrada1 || '',
            pausaInicio: d.saida1 || '',
            pausaFim: d.entrada2 || '',
            saida: d.saida2 || '',
            totalHours: `${Math.floor(d.totalWorkedMinutes / 60)}h ${d.totalWorkedMinutes % 60}m`,
          }))}
        />
      )}

      <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded border border-slate-200">
        <button
          onClick={() => onMonthChange(selectedMonth === 0 ? 11 : selectedMonth - 1)}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
        >
          ❮
        </button>
        <div className="flex items-center gap-2 px-2">
          <select
            value={selectedMonth}
            onChange={(e) => onMonthChange(Number(e.target.value))}
            className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx} className="bg-white text-slate-800">
                {name}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => onYearChange(Number(e.target.value))}
            className="bg-transparent text-xs font-bold text-accent focus:outline-none cursor-pointer"
          >
            {[2024, 2025, 2026, 2027].map((yr) => (
              <option key={yr} value={yr} className="bg-white text-slate-800">
                {yr}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => onMonthChange(selectedMonth === 11 ? 0 : selectedMonth + 1)}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
        >
          ❯
        </button>
      </div>
    </div>
  </header>
);
