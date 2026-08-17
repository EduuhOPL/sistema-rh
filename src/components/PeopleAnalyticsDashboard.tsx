import React, { useState, useMemo } from 'react';
import { AIPredictiveInsightsCard } from './analytics/AIPredictiveInsightsCard';
import { TrendingUp, Users, RefreshCw, AlertTriangle, DollarSign } from 'lucide-react';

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
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      
      {/* HEADER DO DASHBOARD */}
      <header className="bg-white border border-slate-200 rounded p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            <span>People Analytics & Indicadores Corporativos</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Visão consolidada de Headcount, Folha, Turnover, Absenteísmo e Custos de Frequência.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="bg-white border border-slate-300 text-xs font-semibold text-slate-700 rounded px-3 py-1.5 focus:outline-none focus:border-[#20a8d8] cursor-pointer shadow-sm"
          >
            <option value="2026-08">Período: Agosto / 2026</option>
            <option value="2026-07">Período: Julho / 2026</option>
            <option value="2026-06">Período: Junho / 2026</option>
          </select>
        </div>
      </header>

      {/* COPILOT IA DE PEOPLE ANALYTICS */}
      <AIPredictiveInsightsCard />

      {/* 4 CARDS DE MÉTRICA SUPERIORES ESTILO COREUI (AZUL, CIANO, AMARELO, VERMELHO) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* CARD 1: AZUL (Headcount Ativo) */}
        <div className="bg-[#2563EB] text-white rounded-xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden min-h-[120px]">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-3xl font-extrabold tracking-tight">{kpis.totalHeadcount}</div>
              <div className="text-xs font-semibold uppercase opacity-90 mt-1">Colaboradores Ativos</div>
            </div>
            <Users className="w-6 h-6 opacity-80" />
          </div>
          {/* Mini Gráfico de Onda Fictício */}
          <div className="mt-4 opacity-75">
            <svg className="w-full h-8" viewBox="0 0 100 25" preserveAspectRatio="none">
              <path d="M0,20 Q25,5 50,15 T100,8 L100,25 L0,25 Z" fill="rgba(255,255,255,0.2)" />
              <path d="M0,20 Q25,5 50,15 T100,8" fill="none" stroke="white" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* CARD 2: CIANO (Presença & Turnover) */}
        <div className="bg-sky-600 text-white rounded-xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden min-h-[120px]">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-3xl font-extrabold tracking-tight">{kpis.currentTurnover}</div>
              <div className="text-xs font-semibold uppercase opacity-90 mt-1">Taxa de Turnover (Mês)</div>
            </div>
            <RefreshCw className="w-6 h-6 opacity-80" />
          </div>
          {/* Mini Gráfico Fictício */}
          <div className="mt-4 opacity-75">
            <svg className="w-full h-8" viewBox="0 0 100 25" preserveAspectRatio="none">
              <path d="M0,15 Q30,22 60,8 T100,18 L100,25 L0,25 Z" fill="rgba(255,255,255,0.2)" />
              <path d="M0,15 Q30,22 60,8 T100,18" fill="none" stroke="white" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* CARD 3: AMARELO (Absenteísmo) */}
        <div className="bg-amber-500 text-white rounded-xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden min-h-[120px]">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-3xl font-extrabold tracking-tight">{kpis.avgAbsenteeism}</div>
              <div className="text-xs font-semibold uppercase opacity-90 mt-1">Taxa de Absenteísmo</div>
            </div>
            <AlertTriangle className="w-6 h-6 opacity-80" />
          </div>
          {/* Mini Gráfico Fictício */}
          <div className="mt-4 opacity-75">
            <svg className="w-full h-8" viewBox="0 0 100 25" preserveAspectRatio="none">
              <path d="M0,10 Q20,18 50,5 T100,12 L100,25 L0,25 Z" fill="rgba(255,255,255,0.2)" />
              <path d="M0,10 Q20,18 50,5 T100,12" fill="none" stroke="white" strokeWidth="2" />
            </svg>
          </div>
        </div>

        {/* CARD 4: VERMELHO (Horas Extras) */}
        <div className="bg-rose-600 text-white rounded-xl p-4 shadow-sm flex flex-col justify-between relative overflow-hidden min-h-[120px]">
          <div className="flex justify-between items-start">
            <div>
              <div className="text-3xl font-extrabold tracking-tight">{kpis.overtimeCostFormatted}</div>
              <div className="text-xs font-semibold uppercase opacity-90 mt-1">Custo Horas Extras</div>
            </div>
            <DollarSign className="w-6 h-6 opacity-80" />
          </div>
          {/* Mini Barras Fictícias */}
          <div className="mt-4 flex items-end gap-1 h-8 opacity-75">
            <div className="flex-1 bg-white h-4 rounded-t-sm" />
            <div className="flex-1 bg-white h-6 rounded-t-sm" />
            <div className="flex-1 bg-white h-3 rounded-t-sm" />
            <div className="flex-1 bg-white h-7 rounded-t-sm" />
            <div className="flex-1 bg-white h-5 rounded-t-sm" />
            <div className="flex-1 bg-white h-8 rounded-t-sm" />
          </div>
        </div>

      </div>

      {/* CARD PRINCIPAL DE TRÁFEGO E FREQUÊNCIA ESTILO COREUI TRAFFIC CHART */}
      <div className="bg-white border border-slate-200 rounded p-6 shadow-sm space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-800">Tráfego de Frequência & Presença</h2>
            <p className="text-xs text-slate-400">Novembro / Agosto 2026 - Registro contínuo de baterias de ponto</p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded border border-slate-200 self-start sm:self-auto">
            {(['Day', 'Month', 'Year'] as const).map((view) => (
              <button
                key={view}
                onClick={() => setTimeView(view)}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                  timeView === view
                    ? 'bg-white text-slate-800 shadow-sm border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {view === 'Day' ? 'Dia' : view === 'Month' ? 'Mês' : 'Ano'}
              </button>
            ))}
          </div>
        </div>

        {/* ÁREA DO GRÁFICO PRINCIPAL */}
        <div className="relative h-64 w-full bg-slate-50/50 rounded border border-slate-100 p-4">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 500 150" preserveAspectRatio="none">
            {/* Linhas horizontais de grade */}
            <line x1="0" y1="30" x2="500" y2="30" stroke="#e2e8f0" strokeDasharray="4 4" />
            <line x1="0" y1="75" x2="500" y2="75" stroke="#e2e8f0" strokeDasharray="4 4" />
            <line x1="0" y1="120" x2="500" y2="120" stroke="#e2e8f0" strokeDasharray="4 4" />

            {/* Curva Principal Azul (Registros Totais) */}
            <path
              d="M0,90 Q60,30 120,60 T240,40 T360,20 T500,70"
              fill="none"
              stroke="#20a8d8"
              strokeWidth="2.5"
            />
            
            {/* Curva Verde (Presença Efetiva) */}
            <path
              d="M0,100 Q60,70 120,80 T240,65 T360,50 T500,85"
              fill="none"
              stroke="#4dbd74"
              strokeWidth="2.5"
            />
          </svg>
          
          <div className="flex justify-between text-[11px] font-semibold text-slate-400 mt-2 px-1 font-mono">
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
            <span>Dom</span>
          </div>
        </div>

        {/* RODAPÉ DO TRAFFIC CARD COM ESTATÍSTICAS EM COLUNAS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-slate-100 text-center">
          <div className="p-2 border-r border-slate-100 last:border-0">
            <div className="text-xs text-slate-400 font-medium">Registros Totais</div>
            <div className="text-base font-extrabold text-slate-800 mt-0.5">29.703 PONTOS</div>
            <div className="w-full bg-slate-100 h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#4dbd74] h-full w-[40%]" />
            </div>
          </div>

          <div className="p-2 border-r border-slate-100 last:border-0">
            <div className="text-xs text-slate-400 font-medium">Colaboradores Únicos</div>
            <div className="text-base font-extrabold text-slate-800 mt-0.5">162 USUÁRIOS</div>
            <div className="w-full bg-slate-100 h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#20a8d8] h-full w-[85%]" />
            </div>
          </div>

          <div className="p-2 border-r border-slate-100 last:border-0">
            <div className="text-xs text-slate-400 font-medium">Horas Trabalhadas</div>
            <div className="text-base font-extrabold text-slate-800 mt-0.5">78.706 HORAS</div>
            <div className="w-full bg-slate-100 h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#f8cb00] h-full w-[60%]" />
            </div>
          </div>

          <div className="p-2 border-r border-slate-100 last:border-0">
            <div className="text-xs text-slate-400 font-medium">Novas Admissões</div>
            <div className="text-base font-extrabold text-slate-800 mt-0.5">9 ADMISSÕES</div>
            <div className="w-full bg-slate-100 h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#f86c6b] h-full w-[80%]" />
            </div>
          </div>

          <div className="p-2 col-span-2 md:col-span-1">
            <div className="text-xs text-slate-400 font-medium">Taxa de Assiduidade</div>
            <div className="text-base font-extrabold text-slate-800 mt-0.5">98.2%</div>
            <div className="w-full bg-slate-100 h-1 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#20a8d8] h-full w-[98%]" />
            </div>
          </div>
        </div>

      </div>

      {/* SEÇÃO INFERIOR COM DISTRIBUIÇÃO E TABELA */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* DISTRIBUIÇÃO DE HEADCOUNT */}
        <div className="bg-white border border-slate-200 rounded p-6 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
            <h2 className="text-base font-bold text-slate-800">Distribuição de Headcount por Setor</h2>
            <span className="text-xs font-semibold text-[#20a8d8]">Proporção (%)</span>
          </div>

          <div className="space-y-3">
            {departmentData.map((dept) => {
              const percentage = Math.round((dept.headcount / kpis.totalHeadcount) * 100);

              return (
                <div key={dept.department} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-700">{dept.department}</span>
                    <span className="text-slate-500 font-mono">
                      {dept.headcount} colab. ({percentage}%)
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-slate-100 rounded overflow-hidden flex">
                    <div
                      className="h-full bg-[#20a8d8] rounded transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* TABELA COMPACTA DE RESUMO */}
        <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-4 border-b border-slate-100 bg-slate-50">
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Métricas Consolidadas por Departamento
            </h2>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Setor</th>
                  <th className="py-2.5 px-2 text-center">Headcount</th>
                  <th className="py-2.5 px-2 text-center">H. Extras</th>
                  <th className="py-2.5 px-3 text-center">Absenteísmo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {departmentData.map((d) => (
                  <tr key={d.department} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-sans font-semibold text-slate-800">{d.department}</td>
                    <td className="py-2.5 px-2 text-center text-slate-600">{d.headcount}</td>
                    <td className="py-2.5 px-2 text-center text-amber-600 font-bold">{d.overtimeHours}h</td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                        d.absenteeismRate > 2.5 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        {d.absenteeismRate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
};

export default PeopleAnalyticsDashboard;
