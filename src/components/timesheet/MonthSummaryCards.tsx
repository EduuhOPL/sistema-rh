import React from 'react';

interface MonthSummaryCardsProps {
  workedFormatted: string;
  balanceFormatted: string;
  balanceValue: number;
  inconsistencies: number;
}

export const MonthSummaryCards: React.FC<MonthSummaryCardsProps> = ({
  workedFormatted,
  balanceFormatted,
  balanceValue,
  inconsistencies,
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
      <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Horas Trabalhadas</span>
      <div className="text-2xl font-extrabold text-slate-800 font-mono">{workedFormatted}</div>
    </div>
    <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
      <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Saldo do Mês</span>
      <div className={`text-2xl font-extrabold font-mono ${balanceValue >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
        {balanceFormatted}
      </div>
    </div>
    <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
      <span className="text-xs font-bold uppercase text-slate-500 block mb-1">Divergências</span>
      <div className="text-2xl font-extrabold text-amber-600 font-mono">{inconsistencies} dia(s)</div>
    </div>
  </div>
);
