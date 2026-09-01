import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ShieldAlert, Sun, Users } from 'lucide-react';

function formatDateBR(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

interface VacationKpisProps {
  saldoDias: number;
  cycleStart: string | null;
  cycleEnd: string | null;
  monthsCompleted: number;
  riskCount: number;
  ausentesHoje: string[];
}

export const VacationKpis: React.FC<VacationKpisProps> = ({ saldoDias, cycleStart, cycleEnd, monthsCompleted, riskCount, ausentesHoje }) => (
  <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
    {/* KPI 1: MEU SALDO ATUAL */}
    <Card className="p-5 border-slate-200/80 rounded-xl shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Meu Saldo de Férias</span>
        <span className="p-2 bg-app-raised text-ink-muted rounded-lg border border-line">
          <Sun className="w-4 h-4 text-current" />
        </span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-bold text-ink tabular-nums tracking-tight">{saldoDias} Dias</span>
        <Badge variant="success" size="sm" className="font-mono font-medium">
          {monthsCompleted}/12 Meses Concluídos
        </Badge>
      </div>
      <p className="text-[11px] text-slate-500 font-normal">
        Período Aquisitivo Vigente:{' '}
        <strong className="text-slate-700">
          {cycleStart && cycleEnd ? `${formatDateBR(cycleStart)} - ${formatDateBR(cycleEnd)}` : 'Não disponível'}
        </strong>
      </p>
    </Card>

    {/* KPI 2: ALERTAS DE RISCO DE DOBRA */}
    <Card className="p-5 border-slate-200/80 rounded-xl shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Risco de Férias em Dobro</span>
        <span className="p-2 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
          <ShieldAlert className="w-4 h-4" />
        </span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-bold text-amber-600 tabular-nums tracking-tight">{riskCount} Colaborador{riskCount !== 1 ? 'es' : ''}</span>
        {riskCount > 0 && (
          <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
            Ação Necessária
          </span>
        )}
      </div>
      <p className="text-[11px] text-slate-500 font-normal">Vencimento nos próximos 60 dias conforme prazo concessivo CLT.</p>
    </Card>

    {/* KPI 3: AUSENTES HOJE */}
    <Card className="p-5 border-slate-200/80 rounded-xl shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">Ausentes Hoje em Férias</span>
        <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
          <Users className="w-4 h-4" />
        </span>
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-bold text-ink tabular-nums tracking-tight">{ausentesHoje.length} Pessoa{ausentesHoje.length !== 1 ? 's' : ''}</span>
        <span className="text-xs font-mono font-medium text-slate-500 truncate max-w-[140px]">{ausentesHoje.join(', ') || '—'}</span>
      </div>
      <p className="text-[11px] text-slate-500 font-normal">Colaboradores com férias aprovadas em curso hoje.</p>
    </Card>
  </section>
);
