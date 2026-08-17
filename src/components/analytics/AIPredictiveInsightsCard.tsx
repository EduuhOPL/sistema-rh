import React from 'react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Sparkles, Bot } from 'lucide-react';

export interface BurnoutRiskAlert {
  id: string;
  employeeName: string;
  department: string;
  overtimeHoursThisMonth: number;
  riskLevel: 'ALTO' | 'MEDIO' | 'BAIXO';
  reason: string;
}

export const AIPredictiveInsightsCard: React.FC = () => {
  const alerts: BurnoutRiskAlert[] = [
    {
      id: 'alert-1',
      employeeName: 'Eduardo Souza',
      department: 'Tecnologia da Informação',
      overtimeHoursThisMonth: 34,
      riskLevel: 'ALTO',
      reason: 'Excesso de 34 horas extras no mês acumuladas sem folga compensatória nas últimas 3 semanas.',
    },
    {
      id: 'alert-2',
      employeeName: 'Mariana Oliveira',
      department: 'Recursos Humanos',
      overtimeHoursThisMonth: 18,
      riskLevel: 'MEDIO',
      reason: 'Tendência de acúmulo de jornadas estendidas em dias consecutivos de fechamento.',
    },
  ];

  return (
    <Card
      header={
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 font-semibold">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                Copilot IA - Análise Preditiva de People Analytics
                <span className="text-[10px] bg-indigo-100 text-indigo-700 font-semibold px-2 py-0.5 rounded-full border border-indigo-200">
                  Modelo Ativo
                </span>
              </h3>
              <p className="text-xs text-slate-500 font-normal">
                Diagnóstico em tempo real sobre Risco de Burnout, Turnover e Sobrecarga de Jornada
              </p>
            </div>
          </div>

          <Badge variant="info" size="sm">
            2 Alertas Preditivos
          </Badge>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Banner de Sumário Inteligente */}
        <div className="p-3.5 bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 rounded-lg text-xs text-slate-700 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bot className="w-5 h-5 text-indigo-600 flex-shrink-0" />
            <div>
              <span className="text-slate-800 font-semibold">Insights Gerados pela IA:</span>
              <p className="text-slate-600 mt-0.5 font-normal">
                Identificamos uma variação de <span className="font-semibold text-indigo-700">+12% de horas extras</span> no departamento de TI em comparação com o mês anterior. Recomendamos redistribuição de demandas para evitar retenção de talentos.
              </p>
            </div>
          </div>
        </div>

        {/* Lista de Alertas Preditivos por Colaborador */}
        <div className="space-y-2.5">
          <h4 className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
            Colaboradores com Risco de Sobrecarga (Burnout / Turnover)
          </h4>

          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="p-3.5 bg-white border border-slate-200 rounded-lg shadow-2xs hover:border-slate-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-2.5 h-2.5 rounded-full ${
                    alert.riskLevel === 'ALTO'
                      ? 'bg-rose-500 animate-pulse'
                      : 'bg-amber-500'
                  }`}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-800">{alert.employeeName}</span>
                    <span className="text-[11px] text-slate-400">({alert.department})</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 font-normal">{alert.reason}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <Badge
                  variant={alert.riskLevel === 'ALTO' ? 'danger' : 'warning'}
                  size="sm"
                >
                  Risco {alert.riskLevel}: {alert.overtimeHoursThisMonth}h extras
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
