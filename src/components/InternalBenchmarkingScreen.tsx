import React, { useState } from 'react';
import {
  TrendingUp,
  BarChart3,
  Building2,
  Download,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Database,
} from 'lucide-react';
import { PageHeader, Card, Button, Badge } from './ui';
import { InternalBenchmarkingService } from '../services/internalBenchmarkingService';
import { BIDataWarehouseService } from '../services/biDataWarehouseService';

export const InternalBenchmarkingScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'benchmarking' | 'datawarehouse'>('benchmarking');
  const units = InternalBenchmarkingService.getBenchmarkUnits();

  const [unitAId, setUnitAId] = useState<string>('branch-sp-matriz');
  const [unitBId, setUnitBId] = useState<string>('branch-rj-filial');

  const comparison = InternalBenchmarkingService.compareUnits(unitAId, unitBId);
  const dwDataset = BIDataWarehouseService.generateStarSchemaDataset();

  const handleDownloadCsv = () => {
    const csv = BIDataWarehouseService.exportToCSV(dwDataset);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GridRH_DataWarehouse_Anonimizado_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleDownloadJson = () => {
    const jsonStr = JSON.stringify(dwDataset, null, 2);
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
        subtitle="Compare indicadores operacionais entre filiais/departamentos e exporte dados anonimizados para Power BI e Metabase"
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

      {/* ABA 1: BENCHMARKING INTERNO MULTI-UNIDADE */}
      {activeTab === 'benchmarking' && (
        <div className="space-y-6">

          {/* SELETORES DE COMPARAÇÃO */}
          <Card className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
              {/* Unidade A */}
              <div className="md:col-span-5 space-y-1.5">
                <label className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-accent" />
                  <span>Unidade A (Referência)</span>
                </label>
                <select
                  value={unitAId}
                  onChange={(e) => setUnitAId(e.target.value)}
                  className="w-full p-2.5 bg-app-surface border border-line rounded text-xs font-semibold text-ink focus:outline-none focus:border-accent"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.type}) &bull; {u.headcount} colabs
                    </option>
                  ))}
                </select>
              </div>

              {/* VS Badge */}
              <div className="md:col-span-1 text-center font-bold text-xs text-accent uppercase font-mono">
                VS
              </div>

              {/* Unidade B */}
              <div className="md:col-span-5 space-y-1.5">
                <label className="text-xs font-bold text-ink-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-accent" />
                  <span>Unidade B (Comparada)</span>
                </label>
                <select
                  value={unitBId}
                  onChange={(e) => setUnitBId(e.target.value)}
                  className="w-full p-2.5 bg-app-surface border border-line rounded text-xs font-semibold text-ink focus:outline-none focus:border-accent"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.type}) &bull; {u.headcount} colabs
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>

          {/* CARDS COMPARATIVOS DE KPIS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparison.differences.map((item, idx) => (
              <Card key={idx} className="p-5 space-y-3">
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">
                  {item.label}
                </span>

                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <span className="text-[10px] text-ink-faint block truncate max-w-[100px]">{comparison.unitA.name}</span>
                    <span className={`text-xl font-bold font-mono tabular-nums ${item.betterUnit === 'A' ? 'text-ok' : 'text-ink'}`}>
                      {item.valA}{item.unitSymbol}
                    </span>
                  </div>

                  <div className="h-8 w-px bg-line" />

                  <div className="text-right">
                    <span className="text-[10px] text-ink-faint block truncate max-w-[100px]">{comparison.unitB.name}</span>
                    <span className={`text-xl font-bold font-mono tabular-nums ${item.betterUnit === 'B' ? 'text-ok' : 'text-ink'}`}>
                      {item.valB}{item.unitSymbol}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-line text-[10px] flex items-center justify-between font-semibold">
                  <span className="text-ink-muted">Diferença: {Math.abs(item.diff)}{item.unitSymbol}</span>
                  <Badge variant={item.betterUnit === 'A' ? 'info' : 'success'} size="sm">
                    {item.betterUnit === 'A' ? `${comparison.unitA.name} (+)` : `${comparison.unitB.name} (+)`}
                  </Badge>
                </div>
              </Card>
            ))}
          </div>

          {/* RECOMENDAÇÕES */}
          <Card className="p-5 bg-app-raised border-line space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <h3 className="text-xs font-bold text-ink uppercase tracking-wider">
                Diagnóstico Executivo & Insights de Benchmarking
              </h3>
            </div>

            <ul className="space-y-2 text-xs text-ink">
              {comparison.aiRecommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <ArrowRight className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* TABELA GERAL DE RANKING DE UNIDADES */}
          <Card noPadding>
            <div className="p-4 border-b border-line bg-app-raised">
              <h2 className="text-xs font-bold text-ink uppercase tracking-wider">Ranking Geral de Performance</h2>
              <p className="text-[11px] text-ink-muted mt-0.5">Métricas consolidadas de todas as filiais e departamentos.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-app-raised text-ink-faint font-mono text-[9.5px] uppercase tracking-wider border-b border-line">
                  <tr>
                    <th className="py-2.5 px-4">Unidade / Setor</th>
                    <th className="py-2.5 px-3">Headcount</th>
                    <th className="py-2.5 px-3">Absenteísmo</th>
                    <th className="py-2.5 px-3">Horas Extras</th>
                    <th className="py-2.5 px-3">eNPS Clima</th>
                    <th className="py-2.5 px-3">LMS Aderência</th>
                    <th className="py-2.5 px-4 text-right">Score Geral</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line font-mono tabular-nums">
                  {units.map((u) => (
                    <tr key={u.id} className="hover:bg-app-raised/50">
                      <td className="py-3 px-4 font-sans">
                        <span className="font-bold text-ink block">{u.name}</span>
                        <span className="text-[10px] text-ink-muted">{u.type}</span>
                      </td>
                      <td className="py-3 px-3">{u.headcount}</td>
                      <td className="py-3 px-3">{u.taxaAbsenteismo}%</td>
                      <td className="py-3 px-3">{u.horasExtrasPorColaborador}h</td>
                      <td className="py-3 px-3 font-bold text-ok">+{u.enpsClima}</td>
                      <td className="py-3 px-3">{u.conclusaoTreinamentosLMS}%</td>
                      <td className="py-3 px-4 text-right font-bold text-accent">
                        {u.scoreGeralPerformance} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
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

              <Button variant="primary" size="md" onClick={handleDownloadCsv} className="w-full font-bold">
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
                  <h2 className="text-sm font-bold text-ink">Modelo Star Schema (Fatos & Dimensões)</h2>
                  <p className="text-xs text-ink-muted">Estrutura multidimensional otimizada para Data Lakes e BigQuery.</p>
                </div>
              </div>

              <div className="p-4 bg-app-raised rounded-xl border border-line text-xs space-y-2">
                <span className="font-semibold block text-ink">Tabelas Disponíveis no Schema:</span>
                <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                  <li><code>Fact_Jornada_Ponto</code>: Horas extras, atrasos e absenteísmo</li>
                  <li><code>Fact_Folha_Custos</code>: Massa salarial, INSS patronal e benefícios</li>
                  <li><code>Fact_Clima_eNPS</code>: Sentimento e satisfação por trimestre</li>
                </ul>
              </div>

              <Button variant="outline" size="md" onClick={handleDownloadJson} className="w-full font-bold">
                <Download className="w-4 h-4 mr-2" />
                Exportar JSON Schema Completo
              </Button>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

export default InternalBenchmarkingScreen;
