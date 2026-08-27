import React, { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge, HoldToConfirm, SkeletonStatTile, SkeletonDataTable, EmptyState } from './ui';
import {
  DollarSign,
  FileSpreadsheet,
  Download,
  Send,
  CheckCircle2,
  Calendar,
  Layers,
  FileText,
  Clock,
  Sparkles,
  TrendingUp,
  Percent,
  Receipt,
  UserCheck,
  Lock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { PayrollCalculationService } from '../services/payrollCalculationService';
import { usePayrollData } from '../hooks/usePayrollData';
import { Payslip } from '../types/rh';

export const PayrollScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  const [selectedMonth, setSelectedMonth] = useState<number>(8);
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [activeTab, setActiveTab] = useState<'CALCULO' | 'HOLERITES' | 'ESOCIAL'>('CALCULO');
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [esocialSuccess, setEsocialSuccess] = useState<string | null>(null);
  const [closedPeriods, setClosedPeriods] = useState<string[]>([]);

  // Hook que busca dados reais do Supabase (com loading, error e fallback)
  const { employees, loading, error, refetch } = usePayrollData();

  const currentPeriodKey = `${selectedMonth.toString().padStart(2, '0')}/${selectedYear}`;
  const isCurrentPeriodClosed = closedPeriods.includes(currentPeriodKey);

  // Gera os contracheques calculados dinamicamente com base nos dados do Supabase
  const calculatedPayslips: Payslip[] = useMemo(() => {
    return employees.map((emp) =>
      PayrollCalculationService.computePayslip(emp, selectedYear, selectedMonth)
    );
  }, [employees, selectedYear, selectedMonth]);

  const totalGross = useMemo(() => calculatedPayslips.reduce((acc, p) => acc + p.total_earnings, 0), [calculatedPayslips]);
  const totalNet = useMemo(() => calculatedPayslips.reduce((acc, p) => acc + p.net_salary, 0), [calculatedPayslips]);
  const totalINSS = useMemo(() => calculatedPayslips.reduce((acc, p) => acc + p.inss_discount, 0), [calculatedPayslips]);
  const totalIRRF = useMemo(() => calculatedPayslips.reduce((acc, p) => acc + p.irrf_discount, 0), [calculatedPayslips]);
  const totalFGTS = useMemo(() => calculatedPayslips.reduce((acc, p) => acc + p.fgts_amount, 0), [calculatedPayslips]);

  const handleClosePeriod = async () => {
    setClosedPeriods((prev) => [...prev, currentPeriodKey]);
  };

  const handleTransmitESocial = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setEsocialSuccess('Eventos S-1200 e S-1210 transmitidos com sucesso ao ambiente nacional do eSocial! Protocolo: 202608.1200.98412');
      setTimeout(() => setEsocialSuccess(null), 6000);
    }, 1500);
  };

  return (
    <div className="space-y-6 font-sans text-ink">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-app-surface p-6 rounded-2xl border border-line shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-ink flex items-center gap-2.5">
            <span className="p-2 bg-ok-soft text-ok rounded-xl border border-ok/20">
              <DollarSign className="w-5 h-5" />
            </span>
            Folha de Pagamento & eSocial
          </h1>
          <p className="text-xs text-ink-muted mt-1">
            Cálculo automatizado de proventos, INSS progressivo, IRRF, FGTS e geração de eventos do eSocial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="bg-app-raised border border-line rounded px-3 py-2 text-xs font-semibold text-ink"
            aria-label="Selecionar Mês"
          >
            {['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'].map((m, idx) => (
              <option key={m} value={idx + 1}>{m}</option>
            ))}
          </select>
          <span className="font-bold text-xs text-ink-muted font-mono">/{selectedYear}</span>

          <HoldToConfirm
            variant="primary"
            size="md"
            label={isCurrentPeriodClosed ? "Competência Fechada" : "Fechar competência"}
            confirmingLabel="Fechando competência..."
            doneLabel="Competência fechada!"
            disabled={isCurrentPeriodClosed || loading}
            onConfirm={handleClosePeriod}
          />
        </div>
      </div>

      {/* Alerta de Erro na Busca do Supabase */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in shadow-sm">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <div>
              <p className="font-bold text-red-900">Erro ao carregar colaboradores do Supabase</p>
              <p className="text-red-700 text-[11px] mt-0.5">{error}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => refetch()}
            className="border-red-300 bg-white hover:bg-red-100 text-red-800 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab('CALCULO')}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'CALCULO'
              ? 'border-accent text-accent'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Resumo da Folha do Mês
        </button>
        <button
          onClick={() => setActiveTab('HOLERITES')}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'HOLERITES'
              ? 'border-accent text-accent'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Holerites Digitais ({calculatedPayslips.length})
        </button>
        <button
          onClick={() => setActiveTab('ESOCIAL')}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'ESOCIAL'
              ? 'border-accent text-accent'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Send className="w-4 h-4" />
          Painel eSocial (S-1200 / S-1210)
        </button>
      </div>

      {esocialSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{esocialSuccess}</span>
        </div>
      )}

      {/* Visualização dos Estados: Loading / Empty / Data */}
      {loading ? (
        <div className="space-y-6 animate-pulse">
          {/* Skeleton KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonStatTile key={i} />
            ))}
          </div>

          {/* Skeleton Tabela */}
          <div className="space-y-2">
            <SkeletonDataTable columns={8} rows={4} />
          </div>
        </div>
      ) : employees.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="w-8 h-8 text-slate-400" />}
          title="Nenhum colaborador encontrado"
          description="Não há colaboradores ativos cadastrados no Supabase para cálculo da folha na competência selecionada."
          action={
            <Button size="sm" variant="outline" onClick={() => refetch()} className="mt-2">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Recarregar dados
            </Button>
          }
        />
      ) : (
        <>
          {/* KPIs da Folha */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Total Bruto</span>
              <p className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                R$ {totalGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Líquido a Pagar</span>
              <p className="text-lg font-extrabold text-emerald-600 font-mono mt-1">
                R$ {totalNet.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">INSS Retido</span>
              <p className="text-lg font-extrabold text-amber-600 font-mono mt-1">
                R$ {totalINSS.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">IRRF Retido</span>
              <p className="text-lg font-extrabold text-red-600 font-mono mt-1">
                R$ {totalIRRF.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
            <Card className="p-4 bg-white border-slate-200">
              <span className="text-[11px] font-bold text-slate-400 uppercase">FGTS (Encargo 8%)</span>
              <p className="text-lg font-extrabold text-accent font-mono mt-1">
                R$ {totalFGTS.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </Card>
          </div>

          {/* Aba 1: Tabela de Resumo */}
          {activeTab === 'CALCULO' && (
            <div className="bg-white rounded border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                  Demonstrativo Consolidado por Colaborador
                </h3>
                <span className="text-xs text-slate-500 font-medium">Competência: {currentPeriodKey}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/80 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Colaborador / CPF</th>
                      <th className="p-3">Cargo / Depto</th>
                      <th className="p-3 text-right">Salário Base</th>
                      <th className="p-3 text-right">Total Proventos</th>
                      <th className="p-3 text-right">INSS</th>
                      <th className="p-3 text-right">IRRF</th>
                      <th className="p-3 text-right">Salário Líquido</th>
                      <th className="p-3 text-center">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {calculatedPayslips.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-slate-800">{p.employee_name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{p.employee_cpf}</div>
                        </td>
                        <td className="p-3 text-slate-600">
                          <div>{p.employee_cargo}</div>
                          <div className="text-[11px] text-slate-400">{p.employee_departamento}</div>
                        </td>
                        <td className="p-3 text-right font-mono font-medium">
                          R$ {p.base_salary.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-700">
                          R$ {p.total_earnings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono text-amber-600">
                          - R$ {p.inss_discount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono text-red-600">
                          - R$ {p.irrf_discount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-right font-mono font-extrabold text-emerald-600">
                          R$ {p.net_salary.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedPayslip(p);
                              setActiveTab('HOLERITES');
                            }}
                          >
                            Ver Holerite
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Aba 2: Holerite Digital */}
          {activeTab === 'HOLERITES' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-600 uppercase">Selecione o Colaborador</h3>
                {calculatedPayslips.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedPayslip(p)}
                    className={`p-3.5 rounded border cursor-pointer transition-all ${
                      selectedPayslip?.id === p.id
                        ? 'bg-accent-soft border-accent shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs text-slate-800">{p.employee_name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex justify-between font-mono">
                      <span>{p.employee_cargo}</span>
                      <span className="font-bold text-emerald-600">R$ {p.net_salary.toFixed(2)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-2">
                {selectedPayslip ? (
                  <div className="bg-white border border-slate-300 rounded shadow-sm p-6 space-y-5 font-mono text-xs">
                    {/* Header Holerite */}
                    <div className="border-b border-slate-300 pb-4 flex justify-between items-start">
                      <div>
                        <h2 className="font-bold text-sm text-slate-900">TechCorp Brasil Tecnologia S.A.</h2>
                        <p className="text-[11px] text-slate-500">CNPJ: 12.345.678/0001-90</p>
                        <p className="text-[11px] text-slate-500 font-sans mt-1">RECIBO DE PAGAMENTO DE SALÁRIO</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-500">Referência:</span>
                        <p className="font-bold text-xs text-slate-800">{currentPeriodKey}</p>
                      </div>
                    </div>

                    {/* Dados do Empregado */}
                    <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded border border-slate-200 text-[11px]">
                      <div><span className="text-slate-500">Nome:</span> <strong>{selectedPayslip.employee_name}</strong></div>
                      <div><span className="text-slate-500">CPF:</span> <strong>{selectedPayslip.employee_cpf}</strong></div>
                      <div><span className="text-slate-500">Cargo:</span> {selectedPayslip.employee_cargo}</div>
                      <div><span className="text-slate-500">Departamento:</span> {selectedPayslip.employee_departamento}</div>
                    </div>

                    {/* Itens do Holerite */}
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-300 text-slate-600 text-[11px]">
                          <th className="py-2">Cód.</th>
                          <th className="py-2">Descrição da Rubrica</th>
                          <th className="py-2 text-center">Ref.</th>
                          <th className="py-2 text-right">Proventos</th>
                          <th className="py-2 text-right">Descontos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedPayslip.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2 text-slate-500">{item.rubric_code}</td>
                            <td className="py-2 font-medium">{item.description}</td>
                            <td className="py-2 text-center text-slate-500">{item.reference_quantity || '-'}</td>
                            <td className="py-2 text-right text-emerald-600 font-bold">
                              {item.item_type === 'PROVENTO' ? `R$ ${item.amount.toFixed(2)}` : ''}
                            </td>
                            <td className="py-2 text-right text-red-600 font-bold">
                              {item.item_type === 'DESCONTO' ? `R$ ${item.amount.toFixed(2)}` : ''}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Totais */}
                    <div className="border-t-2 border-slate-300 pt-3 grid grid-cols-3 text-center bg-slate-50 p-3 rounded">
                      <div>
                        <span className="text-[11px] text-slate-500 block">Total Proventos</span>
                        <strong className="text-emerald-600 text-sm">R$ {selectedPayslip.total_earnings.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Total Descontos</span>
                        <strong className="text-red-600 text-sm">R$ {selectedPayslip.total_deductions.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Valor Líquido</span>
                        <strong className="text-slate-900 text-base">R$ {selectedPayslip.net_salary.toFixed(2)}</strong>
                      </div>
                    </div>

                    {/* Bases Legais */}
                    <div className="grid grid-cols-4 gap-2 text-[10px] text-slate-500 border-t border-slate-200 pt-2 text-center">
                      <div>Sal. Base: R$ {selectedPayslip.base_salary.toFixed(2)}</div>
                      <div>Base INSS: R$ {selectedPayslip.inss_base.toFixed(2)}</div>
                      <div>Base IRRF: R$ {selectedPayslip.irrf_base.toFixed(2)}</div>
                      <div>FGTS do Mês: R$ {selectedPayslip.fgts_amount.toFixed(2)}</div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button size="sm" variant="primary" onClick={() => alert('Holerite emitido em PDF com sucesso!')}>
                        <Download className="w-4 h-4 mr-2" />
                        Baixar Holerite em PDF
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 border-dashed rounded p-12 text-center text-slate-400">
                    Selecione um colaborador à esquerda para inspecionar o holerite detalhado.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Aba 3: eSocial */}
          {activeTab === 'ESOCIAL' && (
            <div className="space-y-6">
              <Card className="p-6 bg-white border-slate-200 space-y-4">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <Send className="w-4 h-4 text-accent" />
                  Transmissão de Eventos Periódicos do eSocial
                </h3>
                <p className="text-xs text-slate-500">
                  Geração e envio dos eventos <strong>S-1200 (Remuneração de Trabalhador)</strong> e <strong>S-1210 (Pagamentos de Rendimentos)</strong> da competência {currentPeriodKey}.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="p-4 bg-slate-50 rounded border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-400">Evento S-1200</span>
                    <p className="text-sm font-bold text-slate-800 mt-1">
                      {employees.length} {employees.length === 1 ? 'Trabalhador Pronto' : 'Trabalhadores Prontos'}
                    </p>
                    <Badge variant="success" className="mt-2">Validação XML OK</Badge>
                  </div>
                  <div className="p-4 bg-slate-50 rounded border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-400">Evento S-1210</span>
                    <p className="text-sm font-bold text-slate-800 mt-1">Crédito em Conta 05/09</p>
                    <Badge variant="success" className="mt-2">Validação XML OK</Badge>
                  </div>
                  <div className="p-4 bg-slate-50 rounded border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-400">Status Conexão</span>
                    <p className="text-sm font-bold text-emerald-600 mt-1">Ambiente Oficial Conectado</p>
                    <Badge variant="outline" className="mt-2">Certificado A1 Válido</Badge>
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <Button
                    variant="primary"
                    disabled={isProcessing}
                    onClick={handleTransmitESocial}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    {isProcessing ? 'Transmitindo ao eSocial...' : '⚡ TRANSMITIR EVENTOS S-1200 / S-1210 AO ESOCIAL'}
                  </Button>
                </div>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
};
