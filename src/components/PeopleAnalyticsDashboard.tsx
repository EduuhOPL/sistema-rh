import React, { useState, useMemo } from 'react';
import { AIPredictiveInsightsCard } from './analytics/AIPredictiveInsightsCard';
import { PageHeader, StatTile, Card, Badge } from './ui';

export interface DepartmentMetric {
  department: string;
  headcount: number;
  avgSalary: number;
  overtimeHours: number;
  absenteeismRate: number;
}

export interface TurnoverTrend {
  month: string;
  admissions: number;
  dismissals: number;
  turnoverRate: number;
}

export const PeopleAnalyticsDashboard: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-08');
  const [timeView, setTimeView] = useState<'Day' | 'Month' | 'Year'>('Month');

  const departmentData: DepartmentMetric[] = useMemo(
    () => [
      { department: 'Tecnologia da Informação', headcount: 45, avgSalary: 9500, overtimeHours: 120, absenteeismRate: 1.8 },
      { department: 'Recursos Humanos', headcount: 12, avgSalary: 6800, overtimeHours: 24, absenteeismRate: 1.2 },
      { department: 'Financeiro', headcount: 18, avgSalary: 7400, overtimeHours: 45, absenteeismRate: 2.1 },
      { department: 'Produto & Design', headcount: 22, avgSalary: 8200, overtimeHours: 60, absenteeismRate: 1.5 },
      { department: 'Operações & Logística', headcount: 65, avgSalary: 4200, overtimeHours: 210, absenteeismRate: 3.4 },
    ],
    []
  );

  const turnoverTrends: TurnoverTrend[] = useMemo(
    () => [
      { month: 'Mar/26', admissions: 12, dismissals: 2, turnoverRate: 1.4 },
      { month: 'Abr/26', admissions: 8, dismissals: 3, turnoverRate: 2.1 },
      { month: 'Mai/26', admissions: 15, dismissals: 1, turnoverRate: 0.8 },
      { month: 'Jun/26', admissions: 10, dismissals: 4, turnoverRate: 2.5 },
      { month: 'Jul/26', admissions: 14, dismissals: 2, turnoverRate: 1.3 },
      { month: 'Ago/26', admissions: 9, dismissals: 1, turnoverRate: 0.7 },
    ],
    []
  );

  const kpis = useMemo(() => {
    const totalHeadcount = departmentData.reduce((acc, curr) => acc + curr.headcount, 0);
    const totalPayroll = departmentData.reduce((acc, curr) => acc + curr.headcount * curr.avgSalary, 0);
    const totalOvertime = departmentData.reduce((acc, curr) => acc + curr.overtimeHours, 0);
    const avgAbsenteeism = (departmentData.reduce((acc, curr) => acc + curr.absenteeismRate, 0) / departmentData.length).toFixed(1);
    
    const overtimeCost = totalOvertime * 55;
    const currentTurnover = turnoverTrends[turnoverTrends.length - 1].turnoverRate;

    return {
      totalHeadcount,
      totalPayrollFormatted: `R$ ${(totalPayroll / 1000).toFixed(1)}k`,
      overtimeCostFormatted: `R$ ${overtimeCost.toLocaleString('pt-BR')}`,
      totalOvertimeHours: totalOvertime,
      avgAbsenteeism: `${avgAbsenteeism}%`,
      currentTurnover: `${currentTurnover}%`,
    };
  }, [departmentData, turnoverTrends]);

  return (
    <div className="space-y-6 font-sans text-ink max-w-7xl mx-auto pb-12">
      {/* HEADER DO DASHBOARD */}
      <PageHeader
        title="People Analytics & Indicadores Corporativos"
        subtitle="Visão consolidada de Headcount, Folha, Turnover, Absenteísmo e Custos de Frequência"
        actions={
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-app-surface border border-line text-xs font-semibold text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent cursor-pointer shadow-sm"
          >
            <option value="2026-08">Período: Agosto / 2026</option>
            <option value="2026-07">Período: Julho / 2026</option>
            <option value="2026-06">Período: Junho / 2026</option>
          </select>
        }
      />

      {/* COPILOT IA DE PEOPLE ANALYTICS */}
      <AIPredictiveInsightsCard />

      {/* 4 CARDS DE MÉTRICA SUPERIORES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          label="Colaboradores Ativos"
          value={kpis.totalHeadcount}
          subtext="Headcount total da organização"
          status="neutral"
        />
        <StatTile
          label="Taxa de Turnover"
          value={kpis.currentTurnover}
          subtext="Variação mensal de rotatividade"
          status="ok"
        />
        <StatTile
          label="Taxa de Absenteísmo"
          value={kpis.avgAbsenteeism}
          subtext="Média de faltas e atrasos"
          status="warn"
        />
        <StatTile
          label="Custo Horas Extras"
          value={kpis.overtimeCostFormatted}
          subtext={`${kpis.totalOvertimeHours} horas acumuladas`}
          status="crit"
        />
      </div>

      {/* CARD PRINCIPAL DE TRÁFEGO E FREQUÊNCIA */}
      <Card className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
          <div>
            <h2 className="text-sm font-bold text-ink">Tráfego de Frequência & Presença</h2>
            <p className="text-xs text-ink-muted">Agosto 2026 - Registro contínuo de baterias de ponto</p>
          </div>

          <div className="flex items-center gap-1 bg-app-raised p-1 rounded border border-line self-start sm:self-auto">
            {(['Day', 'Month', 'Year'] as const).map((view) => (
              <button
                key={view}
                onClick={() => setTimeView(view)}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                  timeView === view
                    ? 'bg-app-surface text-ink shadow-sm border border-line'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {view === 'Day' ? 'Dia' : view === 'Month' ? 'Mês' : 'Ano'}
              </button>
            ))}
          </div>
        </div>

        {/* ÁREA DO GRÁFICO PRINCIPAL */}
        <div className="relative h-64 w-full bg-app-raised rounded-xl border border-line p-4">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 500 150" preserveAspectRatio="none">
            <line x1="0" y1="30" x2="500" y2="30" stroke="currentColor" className="text-line" strokeDasharray="4 4" />
            <line x1="0" y1="75" x2="500" y2="75" stroke="currentColor" className="text-line" strokeDasharray="4 4" />
            <line x1="0" y1="120" x2="500" y2="120" stroke="currentColor" className="text-line" strokeDasharray="4 4" />

            {/* Curva Principal (Registros Totais) */}
            <path
              d="M0,90 Q60,30 120,60 T240,40 T360,20 T500,70"
              fill="none"
              stroke="currentColor"
              className="text-accent"
              strokeWidth="2.5"
            />
            
            {/* Curva (Presença Efetiva) */}
            <path
              d="M0,100 Q60,70 120,80 T240,65 T360,50 T500,85"
              fill="none"
              stroke="currentColor"
              className="text-ok"
              strokeWidth="2.5"
            />
          </svg>
          
          <div className="flex justify-between text-[11px] font-semibold text-ink-faint mt-2 px-1 font-mono">
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
            <span>Dom</span>
          </div>
        </div>

        {/* RODAPÉ DO TRAFFIC CARD */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-line text-center font-sans">
          <div className="p-2 border-r border-line last:border-0">
            <div className="text-xs text-ink-muted font-medium">Registros Totais</div>
            <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">29.703</div>
            <div className="w-full bg-app-raised h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-ok h-full w-[40%]" />
            </div>
          </div>

          <div className="p-2 border-r border-line last:border-0">
            <div className="text-xs text-ink-muted font-medium">Colaboradores Únicos</div>
            <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">162</div>
            <div className="w-full bg-app-raised h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-accent h-full w-[85%]" />
            </div>
          </div>

          <div className="p-2 border-r border-line last:border-0">
            <div className="text-xs text-ink-muted font-medium">Horas Trabalhadas</div>
            <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">78.706h</div>
            <div className="w-full bg-app-raised h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-warn h-full w-[60%]" />
            </div>
          </div>

          <div className="p-2 border-r border-line last:border-0">
            <div className="text-xs text-ink-muted font-medium">Novas Admissões</div>
            <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">9</div>
            <div className="w-full bg-app-raised h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-accent h-full w-[80%]" />
            </div>
          </div>

          <div className="p-2 col-span-2 md:col-span-1">
            <div className="text-xs text-ink-muted font-medium">Taxa de Assiduidade</div>
            <div className="text-base font-extrabold text-ok mt-0.5 font-mono tabular-nums">98.2%</div>
            <div className="w-full bg-app-raised h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-ok h-full w-[98%]" />
            </div>
          </div>
        </div>
      </Card>

      {/* SEÇÃO INFERIOR COM DISTRIBUIÇÃO E TABELA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* DISTRIBUIÇÃO DE HEADCOUNT */}
        <Card className="p-6 space-y-4">
          <div className="border-b border-line pb-3 flex justify-between items-center">
            <h2 className="text-sm font-bold text-ink">Distribuição de Headcount por Setor</h2>
            <span className="text-xs font-semibold text-accent">Proporção (%)</span>
          </div>

          <div className="space-y-3">
            {departmentData.map((dept) => {
              const percentage = Math.round((dept.headcount / kpis.totalHeadcount) * 100);

              return (
                <div key={dept.department} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-ink">{dept.department}</span>
                    <span className="text-ink-muted font-mono tabular-nums">
                      {dept.headcount} colab. ({percentage}%)
                    </span>
                  </div>

                  <div className="w-full h-2 bg-app-raised rounded-full overflow-hidden flex border border-line">
                    <div
                      className="h-full bg-accent rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* TABELA COMPACTA DE RESUMO */}
        <Card className="overflow-hidden flex flex-col justify-between" noPadding>
          <div className="p-4 border-b border-line bg-app-raised">
            <h2 className="text-xs font-bold text-ink uppercase tracking-wider">
              Métricas Consolidadas por Departamento
            </h2>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs text-ink">
              <thead className="bg-app-raised text-ink-faint font-mono text-[9.5px] uppercase tracking-wider border-b border-line">
                <tr>
                  <th className="py-2.5 px-4">Setor</th>
                  <th className="py-2.5 px-3 text-center">Headcount</th>
                  <th className="py-2.5 px-3 text-center">H. Extras</th>
                  <th className="py-2.5 px-4 text-center">Absenteísmo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono tabular-nums">
                {departmentData.map((d) => (
                  <tr key={d.department} className="hover:bg-app-raised/50 transition-colors">
                    <td className="py-2.5 px-4 font-sans font-semibold text-ink">{d.department}</td>
                    <td className="py-2.5 px-3 text-center text-ink-muted">{d.headcount}</td>
                    <td className="py-2.5 px-3 text-center text-warn font-bold">{d.overtimeHours}h</td>
                    <td className="py-2.5 px-4 text-center font-sans">
                      <Badge variant={d.absenteeismRate > 2.5 ? 'warning' : 'success'} size="sm">
                        {d.absenteeismRate}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

      </div>
    </div>
  );
};

export default PeopleAnalyticsDashboard;
