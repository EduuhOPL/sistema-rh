import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Download,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Database,
} from 'lucide-react';
import { PageHeader, Card, Button } from './ui';
import { useDepartmentBenchmarks, useDataWarehouseExport } from './benchmarking/useDepartmentBenchmarkData';
import { BIDataWarehouseService } from '../services/biDataWarehouseService';

interface ComparisonRow {
  label: string;
  valA: number | null;
  valB: number | null;
  unitSymbol: string;
  betterUnit: 'A' | 'B' | 'EQUAL';
  higherIsBetter: boolean;
}

export const InternalBenchmarkingScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'benchmarking' | 'datawarehouse'>('benchmarking');
  const { departments, loading: loadingDepts } = useDepartmentBenchmarks();
  const { dataset, loading: loadingDataset } = useDataWarehouseExport();

  const [deptAId, setDeptAId] = useState<string>('');
  const [deptBId, setDeptBId] = useState<string>('');

  const deptA = departments.find((d) => d.id === deptAId) ?? departments[0];
  const deptB = departments.find((d) => d.id === deptBId) ?? departments[1];

  const comparison: ComparisonRow[] = useMemo(() => {
    if (!deptA || !deptB) return [];
    const rows: ComparisonRow[] = [
      {
        label: 'Headcount Ativo',
        valA: deptA.headcount,
        valB: deptB.headcount,
        unitSymbol: '',
        higherIsBetter: true,
        betterUnit: deptA.headcount === deptB.headcount ? 'EQUAL' : deptA.headcount > deptB.headcount ? 'A' : 'B',
      },
      {
        label: 'Salário Médio',
        valA: deptA.avgSalary,
        valB: deptB.avgSalary,
        unitSymbol: '',
        higherIsBetter: true,
        betterUnit: deptA.avgSalary === deptB.avgSalary ? 'EQUAL' : deptA.avgSalary > deptB.avgSalary ? 'A' : 'B',
      },
      {
        label: 'Aderência a Treinamentos LMS',
        valA: deptA.lmsCompletionRate,
        valB: deptB.lmsCompletionRate,
        unitSymbol: '%',
        higherIsBetter: true,
        betterUnit: deptA.lmsCompletionRate === deptB.lmsCompletionRate ? 'EQUAL' : deptA.lmsCompletionRate > deptB.lmsCompletionRate ? 'A' : 'B',
      },
      {
        label: 'eNPS Médio (Clima)',
        valA: deptA.avgClimateScore,
        valB: deptB.avgClimateScore,
        unitSymbol: '/10',
        higherIsBetter: true,
        betterUnit:
          deptA.avgClimateScore == null || deptB.avgClimateScore == null || deptA.avgClimateScore === deptB.avgClimateScore
            ? 'EQUAL'
            : deptA.avgClimateScore > deptB.avgClimateScore
            ? 'A'
            : 'B',
      },
    ];
    return rows;
  }, [deptA, deptB]);

  const insights: string[] = useMemo(() => {
    if (!deptA || !deptB) return [];
    const items: string[] = [];
    const lmsGap = Math.abs(deptA.lmsCompletionRate - deptB.lmsCompletionRate);
    if (lmsGap > 20) {
      const lower = deptA.lmsCompletionRate < deptB.lmsCompletionRate ? deptA.name : deptB.name;
      items.push(`${lower} está ${lmsGap.toFixed(1)} pontos percentuais atrás em aderência a treinamentos LMS.`);
    }
    if (deptA.avgClimateScore != null && deptB.avgClimateScore != null) {
      const climateGap = Math.abs(deptA.avgClimateScore - deptB.avgClimateScore);
      if (climateGap >= 2) {
        const lower = deptA.avgClimateScore < deptB.avgClimateScore ? deptA.name : deptB.name;
        items.push(`${lower} apresenta clima organizacional mais baixo nas últimas pesquisas de eNPS.`);
      }
    } else {
      items.push('Ainda não há respostas suficientes de pesquisa de clima para um dos departamentos.');
    }
    if (items.length === 0) {
      items.push('Nenhuma divergência relevante encontrada entre os dois departamentos nos indicadores disponíveis.');
    }
    return items;
  }, [deptA, deptB]);

  const handleDownloadCsv = () => {
    if (!dataset) return;
    const csv = BIDataWarehouseService.exportToCSV(dataset);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GridRH_DataWarehouse_Anonimizado_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleDownloadJson = () => {
    if (!dataset) return;
    const jsonStr = JSON.stringify(dataset, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GridRH_DataWarehouse_Schema_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      {/* HEADER EXECUTIVO */}
      <PageHeader
        title="Benchmarking Interno & Data Warehouse BI"
        subtitle="Compare indicadores operacionais entre departamentos e exporte dados anonimizados para Power BI e Metabase"
        actions={
          <div className="flex gap-1 p-1 bg-app-raised rounded-xl border border-line text-xs font-semibold">
            <button
              onClick={() => setActiveTab('benchmarking')}
              className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
                activeTab === 'benchmarking' ? 'bg-app-surface text-accent shadow-sm border border-line' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Benchmarking Comparativo</span>
            </button>

            <button
              onClick={() => setActiveTab('datawarehouse')}
              className={`px-3 py-1.5 rounded transition-colors flex items-center gap-1.5 ${
                activeTab === 'datawarehouse' ? 'bg-app-surface text-accent shadow-sm border border-line' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Warehouse & BI (LGPD)</span>
            </button>
          </div>
        }
      />

      {/* ABA 1: BENCHMARKING INTERNO POR DEPARTAMENTO */}
      {activeTab === 'benchmarking' && (
        <div className="space-y-6">
          {loadingDepts && <p className="text-xs text-ink-muted text-center py-8">Carregando departamentos...</p>}

          {!loadingDepts && departments.length < 2 && (
            <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
              <p className="text-sm font-bold text-ink">É necessário ter pelo menos 2 departamentos com colaboradores ativos para comparar.</p>
            </div>
          )}

          {!loadingDepts && departments.length >= 2 && deptA && deptB && (
            <>
              {/* SELETORES DE COMPARAÇÃO */}
              <Card className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
                  <div className="md:col-span-5 space-y-1.5">
                    <label className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-accent" />
                      <span>Departamento A (Referência)</span>
                    </label>
                    <select
                      value={deptA.id}
                      onChange={(e) => setDeptAId(e.target.value)}
                      className="w-full p-2.5 bg-app-surface border border-line rounded text-xs font-semibold text-ink focus:outline-none focus:border-accent"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} &bull; {d.headcount} colabs
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-1 text-center font-bold text-xs text-accent uppercase font-mono">VS</div>

                  <div className="md:col-span-5 space-y-1.5">
                    <label className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-accent" />
                      <span>Departamento B (Comparado)</span>
                    </label>
                    <select
                      value={deptB.id}
                      onChange={(e) => setDeptBId(e.target.value)}
                      className="w-full p-2.5 bg-app-surface border border-line rounded text-xs font-semibold text-ink focus:outline-none focus:border-accent"
                    >
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} &bull; {d.headcount} colabs
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </Card>

              {/* CARDS COMPARATIVOS DE KPIS */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {comparison.map((item, idx) => (
                  <Card key={idx} className="p-5 space-y-3">
                    <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">{item.label}</span>

                    <div className="flex items-center justify-between">
                      <div className="text-left">
                        <span className="text-[10px] text-ink-faint block truncate max-w-[100px]">{deptA.name}</span>
                        <span className={`text-xl font-bold font-mono tabular-nums ${item.betterUnit === 'A' ? 'text-ok' : 'text-ink'}`}>
                          {item.valA ?? 'N/D'}{item.valA != null ? item.unitSymbol : ''}
                        </span>
                      </div>

                      <div className="h-8 w-px bg-line" />

                      <div className="text-right">
                        <span className="text-[10px] text-ink-faint block truncate max-w-[100px]">{deptB.name}</span>
                        <span className={`text-xl font-bold font-mono tabular-nums ${item.betterUnit === 'B' ? 'text-ok' : 'text-ink'}`}>
                          {item.valB ?? 'N/D'}{item.valB != null ? item.unitSymbol : ''}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {/* INSIGHTS */}
              <Card className="p-5 bg-app-raised border-line space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  <h3 className="text-xs font-bold text-ink uppercase tracking-wider">Diagnóstico Comparativo</h3>
                </div>

                <ul className="space-y-2 text-xs text-ink">
                  {insights.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <ArrowRight className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              {/* TABELA GERAL DE RANKING DE DEPARTAMENTOS */}
              <Card noPadding>
                <div className="p-4 border-b border-line bg-app-raised">
                  <h2 className="text-xs font-bold text-ink uppercase tracking-wider">Ranking Geral por Departamento</h2>
                  <p className="text-[11px] text-ink-muted mt-0.5">Métricas consolidadas de todos os departamentos da empresa.</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-app-raised text-ink-faint font-mono text-[9.5px] uppercase tracking-wider border-b border-line">
                      <tr>
                        <th className="py-2.5 px-4">Departamento</th>
                        <th className="py-2.5 px-3">Headcount</th>
                        <th className="py-2.5 px-3">Salário Médio</th>
                        <th className="py-2.5 px-3">LMS Aderência</th>
                        <th className="py-2.5 px-4 text-right">eNPS Médio</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line font-mono tabular-nums">
                      {departments.map((d) => (
                        <tr key={d.id} className="hover:bg-app-raised/50">
                          <td className="py-3 px-4 font-sans font-bold text-ink">{d.name}</td>
                          <td className="py-3 px-3">{d.headcount}</td>
                          <td className="py-3 px-3">R$ {d.avgSalary.toLocaleString('pt-BR')}</td>
                          <td className="py-3 px-3">{d.lmsCompletionRate}%</td>
                          <td className="py-3 px-4 text-right font-bold text-accent">
                            {d.avgClimateScore != null ? `${d.avgClimateScore}/10` : 'N/D'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      )}

      {/* ABA 2: DATA WAREHOUSE & EXPORTAÇÃO BI ANONIMIZADA (LGPD) */}
      {activeTab === 'datawarehouse' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-ok-soft text-ok rounded-lg border border-ok/20">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink">Conformidade LGPD & Anonimização</h2>
                  <p className="text-xs text-ink-muted">Hash criptográfico irreversível com salt para impedir reidentificação.</p>
                </div>
              </div>

              <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
                <span className="font-semibold block text-ink">Medidas de Proteção Aplicadas:</span>
                <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                  <li>Substituição de CPF e Nomes por IDs Pseudo-Anônimos (ex: <code>ANON_8F9A2B</code>)</li>
                  <li>Agrupamento de salários nominais em faixas salariais agregadas</li>
                  <li>Total aderência aos Artigos 11 e 13 da Lei Geral de Proteção de Dados (LGPD)</li>
                </ul>
              </div>

              <Button variant="primary" size="md" onClick={handleDownloadCsv} disabled={loadingDataset || !dataset} className="w-full font-bold">
                <Download className="w-4 h-4 mr-2" />
                Exportar CSV para Power BI / Metabase
              </Button>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-accent-soft text-accent rounded-lg border border-accent/20">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ink">Dataset Anonimizado (Colaboradores & Clima)</h2>
                  <p className="text-xs text-ink-muted">Estrutura pronta para Data Lakes e ferramentas de BI.</p>
                </div>
              </div>

              <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
                <span className="font-semibold block text-ink">Tabelas Disponíveis no Dataset:</span>
                <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                  <li><code>fatos_colaboradores</code>: departamento, faixa salarial e mês de admissão</li>
                  <li><code>fatos_clima</code>: respostas reais de pesquisa de clima (eNPS)</li>
                  <li>{dataset ? `${dataset.totalRecords} registros no total` : 'Carregando registros...'}</li>
                </ul>
              </div>

              <Button variant="outline" size="md" onClick={handleDownloadJson} disabled={loadingDataset || !dataset} className="w-full font-bold">
                <Download className="w-4 h-4 mr-2" />
                Exportar JSON Completo
              </Button>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default InternalBenchmarkingScreen;
