import React from 'react';
import { Skeleton } from '../ui';
import { ClockSlotType, DayTimesheet } from './types';
import { SLOT_LABELS, STATUS_BADGES } from './constants';
import { formatMinutesToHHMM } from './utils';

interface TimesheetTableProps {
  isLoading: boolean;
  timesheetData: DayTimesheet[];
  isManagerOrAdmin: boolean;
  onOpenSlot: (day: DayTimesheet, slot: ClockSlotType, existingTime?: string) => void;
  onQuickReview: (adjustmentId: string, newStatus: 'APPROVED' | 'REJECTED') => void;
}

const SLOT_KEYS = ['ENTRADA_1', 'SAIDA_1', 'ENTRADA_2', 'SAIDA_2'] as const;

export const TimesheetTable: React.FC<TimesheetTableProps> = ({
  isLoading,
  timesheetData,
  isManagerOrAdmin,
  onOpenSlot,
  onQuickReview,
}) => (
  <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden">
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs text-slate-700">
        <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 uppercase">
          <tr>
            <th className="py-3 px-4">Data / Dia</th>
            <th className="py-3 px-3 text-center">Entrada 1</th>
            <th className="py-3 px-3 text-center">Saída 1</th>
            <th className="py-3 px-3 text-center">Entrada 2</th>
            <th className="py-3 px-3 text-center">Saída 2</th>
            <th className="py-3 px-3 text-center">Total Horas</th>
            <th className="py-3 px-3 text-center">Saldo</th>
            <th className="py-3 px-4 text-center">Status</th>
            <th className="py-3 px-4 text-right">Ações</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <tr key={`skeleton-${i}`} className="h-[44px]">
                <td className="py-3 px-4">
                  <Skeleton className="h-4 w-28 rounded" />
                </td>
                <td className="py-2 px-2 text-center">
                  <Skeleton className="h-7 w-16 mx-auto rounded" />
                </td>
                <td className="py-2 px-2 text-center">
                  <Skeleton className="h-7 w-16 mx-auto rounded" />
                </td>
                <td className="py-2 px-2 text-center">
                  <Skeleton className="h-7 w-16 mx-auto rounded" />
                </td>
                <td className="py-2 px-2 text-center">
                  <Skeleton className="h-7 w-16 mx-auto rounded" />
                </td>
                <td className="py-3 px-3 text-center">
                  <Skeleton className="h-4 w-12 mx-auto rounded" />
                </td>
                <td className="py-3 px-3 text-center">
                  <Skeleton className="h-4 w-12 mx-auto rounded" />
                </td>
                <td className="py-3 px-4 text-center">
                  <Skeleton className="h-5 w-20 mx-auto rounded-full" />
                </td>
                <td className="py-3 px-4 text-right">
                  <Skeleton className="h-7 w-20 ml-auto rounded" />
                </td>
              </tr>
            ))
          ) : (
            timesheetData.map((day) => {
              const badge = STATUS_BADGES[day.status];
              const formattedDay = new Date(day.date + 'T00:00:00').toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: '2-digit',
              });

              return (
                <tr
                  key={day.date}
                  className={`hover:bg-slate-50 transition-colors ${day.isWeekend ? 'bg-slate-50/70 text-slate-400' : ''}`}
                >
                  <td className="py-3 px-4 font-semibold text-slate-800 font-mono">
                    {formattedDay} <span className="text-[11px] text-slate-500 font-normal">({day.dayOfWeek})</span>
                  </td>

                  {/* CÉLULAS CLICÁVEIS DE HORÁRIO INDIVIDUAL */}
                  {SLOT_KEYS.map((slotKey) => {
                    const value =
                      slotKey === 'ENTRADA_1'
                        ? day.entrada1
                        : slotKey === 'SAIDA_1'
                        ? day.saida1
                        : slotKey === 'ENTRADA_2'
                        ? day.entrada2
                        : day.saida2;

                    return (
                      <td key={slotKey} className="py-2 px-2 text-center">
                        {!day.isWeekend ? (
                          <button
                            type="button"
                            onClick={() => onOpenSlot(day, slotKey, value)}
                            className={`group w-full py-1.5 px-2 rounded font-mono font-bold text-xs transition-all flex items-center justify-center gap-1 border ${
                              value
                                ? 'bg-app-raised border-line text-ink hover:bg-accent-soft hover:border-accent hover:text-accent shadow-sm'
                                : 'bg-app-surface border-dashed border-line text-ink-faint hover:bg-accent-soft hover:border-accent hover:text-accent'
                            }`}
                            title={
                              value
                                ? `Clique para tratar ${SLOT_LABELS[slotKey]} (${value})`
                                : `Clique para incluir ${SLOT_LABELS[slotKey]}`
                            }
                          >
                            <span>{value || '--:--'}</span>
                            <svg
                              className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity text-accent"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                              />
                            </svg>
                          </button>
                        ) : (
                          <span className="font-mono text-ink-faint">--:--</span>
                        )}
                      </td>
                    );
                  })}

                  <td className="py-3 px-3 text-center font-mono font-bold text-ink tabular-nums">
                    {day.totalWorkedMinutes > 0
                      ? `${String(Math.floor(day.totalWorkedMinutes / 60)).padStart(2, '0')}:${String(
                          day.totalWorkedMinutes % 60
                        ).padStart(2, '0')}`
                      : '00:00'}
                  </td>
                  <td className="py-3 px-3 text-center font-mono font-bold tabular-nums">
                    {day.isWeekend ? (
                      <span className="text-ink-faint">00:00</span>
                    ) : (
                      <span className={day.balanceMinutes >= 0 ? 'text-ok' : 'text-crit'}>
                        {formatMinutesToHHMM(day.balanceMinutes)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold ${
                        badge.variant === 'success'
                          ? 'bg-ok-soft text-ok border border-ok/20'
                          : badge.variant === 'warning'
                          ? 'bg-warn-soft text-warn border border-warn/20'
                          : badge.variant === 'danger'
                          ? 'bg-crit-soft text-crit border border-crit/20'
                          : badge.variant === 'info'
                          ? 'bg-accent-soft text-accent border border-accent/20'
                          : 'bg-app-raised text-ink-muted border border-line'
                      }`}
                    >
                      {badge.label}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* Ações para Ajuste Pendente (Gestor/RH) */}
                      {isManagerOrAdmin && day.status === 'PENDING_ADJUSTMENT' && day.adjustmentId && (
                        <>
                          <button
                            onClick={() => onQuickReview(day.adjustmentId!, 'APPROVED')}
                            className="px-2 py-1 bg-ok text-white rounded text-[11px] font-bold hover:opacity-90 shadow-sm"
                            title="Aprovar Tratamento"
                          >
                            Aprovar
                          </button>
                          <button
                            onClick={() => onQuickReview(day.adjustmentId!, 'REJECTED')}
                            className="px-2 py-1 bg-crit text-white rounded text-[11px] font-bold hover:opacity-90 shadow-sm"
                            title="Recusar Tratamento"
                          >
                            Recusar
                          </button>
                        </>
                      )}

                      {/* Botão de Tratamento de Ponto */}
                      {!day.isWeekend && (
                        <button
                          onClick={() => onOpenSlot(day, 'ENTRADA_1', day.entrada1)}
                          className={`px-2.5 py-1 rounded text-xs font-bold border transition-all ${
                            isManagerOrAdmin
                              ? 'bg-nav-bg text-white hover:bg-nav-active border-nav-line shadow-sm'
                              : day.status === 'PENDING_ADJUSTMENT'
                              ? 'bg-app-raised text-ink-faint border-line cursor-not-allowed'
                              : 'bg-accent text-accent-on hover:bg-accent-hover border-transparent'
                          }`}
                        >
                          {isManagerOrAdmin
                            ? 'Tratar Ponto'
                            : day.status === 'PENDING_ADJUSTMENT'
                            ? 'Enviado'
                            : 'Solicitar Ajuste'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);
