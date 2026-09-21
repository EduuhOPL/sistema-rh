import React, { useState, useMemo } from 'react';
import { AIPredictiveInsightsCard } from './analytics/AIPredictiveInsightsCard';
import { usePeopleAnalyticsData } from './analytics/usePeopleAnalyticsData';
import { PageHeader, StatTile, Card } from './ui';
import { recentMonths } from '../lib/recentMonths';

export const PeopleAnalyticsDashboard: React.FC = () => {
  const periodOptions = useMemo(() => recentMonths(new Date()), []);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(periodOptions[0].value);
  const { data, loading } = usePeopleAnalyticsData(selectedPeriod);

  const kpis = useMemo(() => {
    const totalPayrollFormatted = data.salaryRestricted ? 'Restrito ao RH' : `R$ ${(data.totalPayroll / 1000).toFixed(1)}k`;
    return {
      totalHeadcount: data.totalHeadcount,
      totalPayrollFormatted,
      admissionsInPeriod: data.attendance.newAdmissions,
      attendanceRate: `${data.attendance.attendanceRate}%`,
    };
  }, [data]);

  const maxWeekdayPunches = Math.max(1, ...data.attendance.weekdaySeries.map((d) => d.totalPunches));

  return (
    <div className="space-y-6 font-sans text-ink max-w-7xl mx-auto pb-12">
      {/* HEADER DO DASHBOARD */}
      <PageHeader
        title="People Analytics & Indicadores Corporativos"
        subtitle="Visão consolidada de Headcount, Folha, Admissões e Frequência"
        actions={
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-app-surface border border-line text-xs font-semibold text-ink rounded px-3 py-1.5 focus:outline-none focus:border-accent cursor-pointer shadow-sm"
          >
            {periodOptions.map((o) => (
              <option key={o.value} value={o.value}>
                Período: {o.label}
              </option>
            ))}
          </select>
        }
      />

      {/* COPILOT IA DE PEOPLE ANALYTICS */}
      <AIPredictiveInsightsCard />

      {loading && <p className="text-xs text-ink-muted text-center py-8">Carregando indicadores...</p>}

      {!loading && (
        <>
          {/* CARDS DE MÉTRICA SUPERIORES */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile
              label="Colaboradores Ativos"
              value={kpis.totalHeadcount}
              subtext="Headcount total da organização"
              status="neutral"
            />
            <StatTile
              label="Folha Base Mensal"
              value={kpis.totalPayrollFormatted}
              subtext="Soma dos salários-base ativos"
              status="ok"
            />
            <StatTile
              label="Novas Admissões"
              value={kpis.admissionsInPeriod}
              subtext="No período selecionado"
              status="accent"
            />
            <StatTile
              label="Taxa de Presença"
              value={kpis.attendanceRate}
              subtext="Colaboradores que bateram ponto no período"
              status="ok"
            />
          </div>

          {/* CARD PRINCIPAL DE TRÁFEGO E FREQUÊNCIA */}
          <Card className="p-6 space-y-6">
            <div className="border-b border-line pb-4">
              <h2 className="text-sm font-bold text-ink">Tráfego de Frequência & Presença</h2>
              <p className="text-xs text-ink-muted">Registros de ponto no período selecionado, por dia da semana</p>
            </div>

            {/* GRÁFICO DE BARRAS POR DIA DA SEMANA */}
            <div className="relative h-64 w-full bg-app-raised rounded-xl border border-line p-4 flex items-end justify-between gap-2">
              {data.attendance.weekdaySeries.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono text-ink-faint">{d.totalPunches}</span>
                  <div
                    className="w-full bg-accent rounded-t"
                    style={{ height: `${Math.max(4, (d.totalPunches / maxWeekdayPunches) * 100)}%` }}
                  />
                  <span className="text-[11px] font-semibold text-ink-muted">{d.day}</span>
                </div>
              ))}
            </div>

            {/* RODAPÉ DO TRAFFIC CARD */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-line text-center font-sans">
              <div className="p-2 border-r border-line last:border-0">
                <div className="text-xs text-ink-muted font-medium">Registros Totais</div>
                <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">{data.attendance.totalPunches}</div>
              </div>

              <div className="p-2 border-r border-line last:border-0">
                <div className="text-xs text-ink-muted font-medium">Colaboradores Únicos</div>
                <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">{data.attendance.uniqueUsers}</div>
              </div>

              <div className="p-2 border-r border-line last:border-0">
                <div className="text-xs text-ink-muted font-medium">Horas em Ponto Registradas</div>
                <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">{data.attendance.registeredHours}h</div>
              </div>

              <div className="p-2 col-span-2 md:col-span-1">
                <div className="text-xs text-ink-muted font-medium">Novas Admissões</div>
                <div className="text-base font-extrabold text-ink mt-0.5 font-mono tabular-nums">{data.attendance.newAdmissions}</div>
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

              {data.departmentData.length === 0 ? (
                <p className="text-xs text-ink-muted text-center py-6">Nenhum colaborador ativo cadastrado.</p>
              ) : (
                <div className="space-y-3">
                  {data.departmentData.map((dept) => {
                    const percentage = data.totalHeadcount > 0 ? Math.round((dept.headcount / data.totalHeadcount) * 100) : 0;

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
              )}
            </Card>

            {/* TABELA COMPACTA DE RESUMO */}
            <Card className="overflow-hidden flex flex-col justify-between" noPadding>
              <div className="p-4 border-b border-line bg-app-raised">
                <h2 className="text-xs font-bold text-ink uppercase tracking-wider">
                  Salário Médio por Departamento
                </h2>
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left text-xs text-ink">
                  <thead className="bg-app-raised text-ink-faint font-mono text-[9.5px] uppercase tracking-wider border-b border-line">
                    <tr>
                      <th className="py-2.5 px-4">Setor</th>
                      <th className="py-2.5 px-3 text-center">Headcount</th>
                      <th className="py-2.5 px-4 text-right">Salário Médio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line font-mono tabular-nums">
                    {data.departmentData.map((d) => (
                      <tr key={d.department} className="hover:bg-app-raised/50 transition-colors">
                        <td className="py-2.5 px-4 font-sans font-semibold text-ink">{d.department}</td>
                        <td className="py-2.5 px-3 text-center text-ink-muted">{d.headcount}</td>
                        <td className="py-2.5 px-4 text-right text-ink">
                          {data.salaryRestricted ? '—' : `R$ ${d.avgSalary.toLocaleString('pt-BR')}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default PeopleAnalyticsDashboard;
