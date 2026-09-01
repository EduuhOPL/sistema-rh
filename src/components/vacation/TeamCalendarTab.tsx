import React, { useMemo } from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Calendar } from 'lucide-react';
import { VacationRequest } from './types';

interface TeamCalendarTabProps {
  teamRequests: VacationRequest[];
}

const STATUS_STYLES: Record<string, { bar: string; badge: string }> = {
  EM_GOZO: { bar: 'bg-ok', badge: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  APROVADO: { bar: 'bg-accent', badge: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  PENDENTE: { bar: 'bg-amber-400', badge: 'text-amber-700 bg-amber-50 border-amber-200' },
};

function monthLabel(refDate: Date): string {
  return refDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(/^\w/, (c) => c.toUpperCase());
}

export const TeamCalendarTab: React.FC<TeamCalendarTabProps> = ({ teamRequests }) => {
  const now = useMemo(() => new Date(), []);
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 1));
  const daysInMonth = Math.round((monthEnd.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24));

  const visibleRequests = teamRequests.filter((r) => {
    if (!['EM_GOZO', 'APROVADO', 'PENDENTE'].includes(r.status)) return false;
    const start = new Date(r.startDate + 'T00:00:00Z');
    const end = new Date(r.endDate + 'T00:00:00Z');
    return start < monthEnd && end >= monthStart;
  });

  return (
    <div className="space-y-6">
      <Card className="p-6 border-slate-200/80 rounded-xl shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
              <Calendar className="w-4 h-4 text-accent" />
              <span>Linha do Tempo de Férias da Equipe ({monthLabel(now)})</span>
            </h2>
            <p className="text-xs text-slate-500 font-normal mt-0.5">
              Monitore ausências simultâneas para evitar desfalques operacionais nos departamentos.
            </p>
          </div>
          <Badge variant="info" size="sm" className="font-mono self-start sm:self-auto">
            {monthLabel(now)}
          </Badge>
        </div>

        {visibleRequests.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">Nenhuma solicitação de férias da equipe neste mês.</p>
        ) : (
          <div className="space-y-4 pt-2">
            {visibleRequests.map((req) => {
              const start = new Date(req.startDate + 'T00:00:00Z');
              const end = new Date(req.endDate + 'T00:00:00Z');
              const clampedStart = start < monthStart ? monthStart : start;
              const clampedEnd = end >= monthEnd ? new Date(monthEnd.getTime() - 1) : end;
              const startOffsetDays = Math.round((clampedStart.getTime() - monthStart.getTime()) / (1000 * 60 * 60 * 24));
              const spanDays = Math.round((clampedEnd.getTime() - clampedStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
              const leftPct = (startOffsetDays / daysInMonth) * 100;
              const widthPct = (spanDays / daysInMonth) * 100;
              const style = STATUS_STYLES[req.status] ?? STATUS_STYLES.PENDENTE;

              return (
                <div key={req.id} className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-accent-soft text-accent border border-accent/20 flex items-center justify-center font-bold text-[10px] flex-shrink-0">
                        {req.employeeName.charAt(0)}
                      </div>
                      <span className="font-semibold text-slate-800">{req.employeeName}</span>
                      <span className="text-[10px] text-slate-400">&bull; {req.department}</span>
                    </div>
                    <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${style.badge}`}>
                      {req.startDate} a {req.endDate} ({req.daysCount} dias)
                      {req.status === 'PENDENTE' ? ' — pendente' : ''}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
                    <div className={`absolute h-full rounded-full ${style.bar}`} style={{ left: `${leftPct}%`, width: `${Math.max(2, widthPct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
