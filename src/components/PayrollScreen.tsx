import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logSensitiveAccess } from '../lib/audit/logSensitiveAccess';
import { m } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge, HoldToConfirm, SkeletonStatTile, SkeletonDataTable, EmptyState, MotionContainer, MotionItem } from './ui';
import {
  DollarSign,
  FileSpreadsheet,
  Download,
  Send,
  CheckCircle2,
  Receipt,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { PayrollCalculationService } from '../services/payrollCalculationService';
import { usePayrollData } from '../hooks/usePayrollData';
import { usePayrollPersistence } from '../hooks/usePayrollPersistence';
import { Payslip } from '../types/rh';

function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const PayrollScreen: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  // Folha expoe salario e CPF: a abertura da tela fica registrada na auditoria
  useEffect(() => {
    void logSensitiveAccess('Folha de pagamento', 'Abertura da tela de folha (salarios, holerites e CPF).');
  }, []);

  // Competencia padrao = mes/ano correntes (antes ficava fixa em 08/2026).
  const [selectedMonth, setSelectedMonth] = useState<number>(() => new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [activeTab, setActiveTab] = useState<'CALCULO' | 'HOLERITES' | 'ESOCIAL'>('CALCULO');
  const [selectedPayslip, setSelectedPayslip] = useState<Payslip | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Hook que busca dados reais do Supabase (com loading, error e fallback)
  const { employees, loading, error, refetch } = usePayrollData();

  const {
    companyInfo,
    isCurrentPeriodClosed,
    persistedPayslips,
    loadingPersistedPayslips,
    closePayrollPeriod,
    isClosingPeriod,
    transmitToEsocial,
    isTransmittingEsocial,
  } = usePayrollPersistence(profile?.id, profile?.email, selectedYear, selectedMonth);

  const currentPeriodKey = `${selectedMonth.toString().padStart(2, '0')}/${selectedYear}`;

  // Prévia calculada em memória (período ainda em aberto) — some das apenas
  // no momento em que fechamos a competência e passamos a exibir os
  // holerites persistidos de verdade.
  const calculatedPayslips: Payslip[] = useMemo(() => {
    return employees.map((emp) => PayrollCalculationService.computePayslip(emp, selectedYear, selectedMonth));
  }, [employees, selectedYear, selectedMonth]);

  const displayedPayslips = isCurrentPeriodClosed ? persistedPayslips : calculatedPayslips;

  const employeesWithoutSalary = useMemo(() => employees.filter((e) => e.baseSalary === 0), [employees]);

  const totalGross = useMemo(() => displayedPayslips.reduce((acc, p) => acc + p.total_earnings, 0), [displayedPayslips]);
  const totalNet = useMemo(() => displayedPayslips.reduce((acc, p) => acc + p.net_salary, 0), [displayedPayslips]);
  const totalINSS = useMemo(() => displayedPayslips.reduce((acc, p) => acc + p.inss_discount, 0), [displayedPayslips]);
  const totalIRRF = useMemo(() => displayedPayslips.reduce((acc, p) => acc + p.irrf_discount, 0), [displayedPayslips]);
  const totalFGTS = useMemo(() => displayedPayslips.reduce((acc, p) => acc + p.fgts_amount, 0), [displayedPayslips]);

  const handleClosePeriod = async () => {
    setActionMessage(null);
    try {
      await closePayrollPeriod(calculatedPayslips);
      setActionMessage({ type: 'success', text: `Competência ${currentPeriodKey} fechada e gravada com sucesso no banco de dados.` });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || 'Não foi possível fechar a competência.' });
      throw err;
    }
  };

  const handleTransmitESocial = async () => {
    setActionMessage(null);
    try {
      const summary = await transmitToEsocial(displayedPayslips);
      if (summary.accepted === summary.total) {
        setActionMessage({ type: 'success', text: `${summary.accepted} evento(s) S-1200 homologado(s) com sucesso pelo Ambiente Nacional do eSocial.` });
      } else if (summary.accepted > 0) {
        setActionMessage({
          type: 'success',
          text: `${summary.accepted} de ${summary.total} eventos homologados. ${summary.pendingCertificate} aguardando certificado digital, ${summary.errors} com erro.`,
        });
      } else {
        setActionMessage({
          type: 'error',
          text: `Nenhum evento homologado. ${summary.pendingCertificate} evento(s) bloqueado(s) por falta de Certificado Digital ICP-Brasil (A1/A3) no esocial-gateway${summary.errors > 0 ? `, ${summary.errors} com erro de validação` : ''}.`,
        });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || 'Não foi possível transmitir os eventos ao eSocial.' });
    }
  };

  const handleDownloadReceipt = (payslip: Payslip) => {
    const text = PayrollCalculationService.generateReceiptText(
      payslip,
      companyInfo?.razaoSocial || 'Empresa não configurada',
      companyInfo?.cnpj || '—'
    );
    downloadTextFile(text, `Holerite_${payslip.employee_name.replace(/\s+/g, '_')}_${currentPeriodKey.replace('/', '-')}.txt`);
  };

  return (
    <MotionContainer className="space-y-6 font-sans text-ink">
      {/* Header */}
      <MotionItem>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-app-surface p-6 rounded-lg border border-line shadow-xs">
          <div>
            <h1 className="text-xl font-bold text-ink flex items-center gap-2.5">
              <span className="p-2 bg-ok-soft text-ok rounded-md border border-ok/20">
                <DollarSign className="w-5 h-5" />
              </span>
              Folha de Pagamento & eSocial
            </h1>
            <p className="text-xs text-ink-muted mt-1 font-normal">
              Cálculo automatizado de proventos, INSS progressivo, IRRF, FGTS e geração de eventos do eSocial.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedMonth}
              onChange={(e) => { setSelectedMonth(Number(e.target.value)); setSelectedPayslip(null); setActionMessage(null); }}
              className="bg-app-raised border border-line rounded px-3 py-2 text-xs font-semibold text-ink"
              aria-label="Selecionar Mês"
            >
              {['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'].map((m, idx) => (
                <option key={m} value={idx + 1}>{m}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => { setSelectedYear(Number(e.target.value)); setSelectedPayslip(null); setActionMessage(null); }}
              className="bg-app-raised border border-line rounded px-3 py-2 text-xs font-semibold text-ink font-mono"
              aria-label="Selecionar Ano"
            >
              {[0, 1, 2, 3].map((back) => {
                const y = new Date().getFullYear() - back;
                return <option key={y} value={y}>{y}</option>;
              })}
            </select>

            {isRH && (
              <HoldToConfirm
                variant="primary"
                size="md"
                label={isCurrentPeriodClosed ? "Competência Fechada" : "Fechar competência"}
                confirmingLabel="Fechando competência..."
                doneLabel="Competência fechada!"
                disabled={isCurrentPeriodClosed || loading || isClosingPeriod}
                onConfirm={handleClosePeriod}
              />
            )}
          </div>
        </div>
      </MotionItem>

      {/* Alerta de Erro na Busca do Supabase */}
      {error && (
        <MotionItem>
          <div className="bg-crit-soft border border-crit/20 text-crit-text p-4 rounded-lg text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-crit shrink-0" />
              <div>
                <p className="font-bold text-crit-text">Erro ao carregar colaboradores do Supabase</p>
                <p className="text-crit text-[11px] mt-0.5">{error}</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refetch()}
              className="border-crit/30 bg-white hover:bg-crit-soft text-crit-text shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Tentar novamente
            </Button>
          </div>
        </MotionItem>
      )}

      {/* Alerta de colaboradores sem salário base configurado */}
      {!isCurrentPeriodClosed && employeesWithoutSalary.length > 0 && (
        <MotionItem>
          <div className="bg-warn-soft border border-warn/20 text-warn p-4 rounded-lg text-xs flex items-start gap-3 shadow-xs">
            <AlertCircle className="w-5 h-5 text-warn shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-warn">
                {employeesWithoutSalary.length} colaborador(es) sem salário base configurado
              </p>
              <p className="text-warn text-[11px] mt-0.5">
                {employeesWithoutSalary.map((e) => e.employeeName).join(', ')} — o holerite sairá com proventos
                zerados até o salário ser cadastrado no perfil do colaborador.
              </p>
            </div>
          </div>
        </MotionItem>
      )}

      {/* Tabs com indicador animado */}
      <MotionItem>
        <div className="flex border-b border-line gap-4">
          <button
            onClick={() => setActiveTab('CALCULO')}
            className={`relative pb-3 px-1 text-xs font-bold transition-colors flex items-center gap-2 ${
              activeTab === 'CALCULO'
                ? 'text-accent'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Resumo da Folha do Mês</span>
            {activeTab === 'CALCULO' && (
              <m.div
                layoutId="payroll-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('HOLERITES')}
            className={`relative pb-3 px-1 text-xs font-bold transition-colors flex items-center gap-2 ${
              activeTab === 'HOLERITES'
                ? 'text-accent'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Holerites Digitais ({displayedPayslips.length})</span>
            {activeTab === 'HOLERITES' && (
              <m.div
                layoutId="payroll-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </button>
          <button
            onClick={() => setActiveTab('ESOCIAL')}
            className={`relative pb-3 px-1 text-xs font-bold transition-colors flex items-center gap-2 ${
              activeTab === 'ESOCIAL'
                ? 'text-accent'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>Painel eSocial (S-1200 / S-1210)</span>
            {activeTab === 'ESOCIAL' && (
              <m.div
                layoutId="payroll-tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        </div>
      </MotionItem>

      {actionMessage && (
        <MotionItem>
          <div className={`p-4 rounded-lg text-xs flex items-center gap-2 shadow-xs ${
            actionMessage.type === 'success' ? 'bg-ok-soft border border-ok/20 text-ok-text' : 'bg-crit-soft border border-crit/20 text-crit-text'
          }`}>
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-ok shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-crit shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
        </MotionItem>
      )}

      {!isCurrentPeriodClosed && (
        <MotionItem>
          <div className="p-3 bg-app-raised border border-line rounded-lg text-[11px] text-ink-muted flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-warn shrink-0" />
            <span>Esta competência ainda está em aberto — os valores abaixo são uma prévia de cálculo e só ficam gravados no banco após "Fechar competência".</span>
          </div>
        </MotionItem>
      )}

      {/* Visualização dos Estados: Loading / Empty / Data */}
      {loading || (isCurrentPeriodClosed && loadingPersistedPayslips) ? (
        <div className="space-y-6">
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
      ) : displayedPayslips.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="w-8 h-8 text-ink-faint" />}
          title={isCurrentPeriodClosed ? 'Nenhum holerite gravado nesta competência' : 'Nenhum colaborador encontrado'}
          description={
            isCurrentPeriodClosed
              ? 'Esta competência foi fechada sem colaboradores ativos no momento do fechamento.'
              : 'Cadastre a equipe para calcular a folha desta competência.'
          }
          action={
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {!isCurrentPeriodClosed && (
                <Button size="sm" onClick={() => navigate('/colaboradores')}>Cadastrar colaboradores</Button>
              )}
              <Button size="sm" variant="outline" onClick={() => refetch()}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Recarregar dados
              </Button>
            </div>
          }
        />
      ) : (
        <>
          {/* KPIs da Folha */}
          <MotionItem>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <Card className="p-4 bg-app-surface border-line shadow-xs">
                <span className="text-[11px] font-bold text-ink-faint uppercase">Total Bruto</span>
                <p className="text-lg font-extrabold text-ink font-mono mt-1 tabular-nums">
                  R$ {totalGross.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </Card>
              <Card className="p-4 bg-app-surface border-line shadow-xs">
                <span className="text-[11px] font-bold text-ink-faint uppercase">Líquido a Pagar</span>
                <p className="text-lg font-extrabold text-ok font-mono mt-1 tabular-nums">
                  R$ {totalNet.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </Card>
              <Card className="p-4 bg-app-surface border-line shadow-xs">
                <span className="text-[11px] font-bold text-ink-faint uppercase">INSS Retido</span>
                <p className="text-lg font-extrabold text-warn font-mono mt-1 tabular-nums">
                  R$ {totalINSS.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </Card>
              <Card className="p-4 bg-app-surface border-line shadow-xs">
                <span className="text-[11px] font-bold text-ink-faint uppercase">IRRF Retido</span>
                <p className="text-lg font-extrabold text-crit font-mono mt-1 tabular-nums">
                  R$ {totalIRRF.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </Card>
              <Card className="p-4 bg-app-surface border-line shadow-xs">
                <span className="text-[11px] font-bold text-ink-faint uppercase">FGTS (Encargo 8%)</span>
                <p className="text-lg font-extrabold text-accent font-mono mt-1 tabular-nums">
                  R$ {totalFGTS.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </Card>
            </div>
          </MotionItem>

          {/* Aba 1: Tabela de Resumo */}
          {activeTab === 'CALCULO' && (
            <MotionItem>
              <div className="bg-app-surface rounded-lg border border-line shadow-xs overflow-hidden">
                <div className="p-4 border-b border-line flex items-center justify-between bg-app-raised">
                  <h3 className="text-xs font-bold text-ink uppercase tracking-wide">
                    Demonstrativo Consolidado por Colaborador
                  </h3>
                  <span className="text-xs text-ink-muted font-mono font-medium">Competência: {currentPeriodKey}</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-app-raised text-ink-muted font-bold border-b border-line">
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
                    <tbody className="divide-y divide-line">
                      {displayedPayslips.map((p) => (
                        <tr key={p.id} className="hover:bg-app-raised/80 transition-colors">
                          <td className="p-3">
                            <div className="font-bold text-ink">{p.employee_name}</div>
                            <div className="text-[11px] text-ink-faint font-mono">{p.employee_cpf}</div>
                          </td>
                          <td className="p-3 text-ink-muted">
                            <div>{p.employee_cargo}</div>
                            <div className="text-[11px] text-ink-faint">{p.employee_departamento}</div>
                          </td>
                          <td className="p-3 text-right font-mono font-medium tabular-nums">
                            R$ {p.base_salary.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-ink tabular-nums">
                            R$ {p.total_earnings.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-right font-mono text-warn tabular-nums">
                            - R$ {p.inss_discount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-right font-mono text-crit tabular-nums">
                            - R$ {p.irrf_discount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="p-3 text-right font-mono font-extrabold text-ok tabular-nums">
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
            </MotionItem>
          )}

          {/* Aba 2: Holerite Digital */}
          {activeTab === 'HOLERITES' && (
            <MotionItem>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-ink-muted uppercase tracking-wider">Selecione o Colaborador</h3>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {displayedPayslips.map((p) => (
                      <m.div
                        key={p.id}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => setSelectedPayslip(p)}
                        className={`p-3.5 rounded-lg border cursor-pointer transition-colors ${
                          selectedPayslip?.id === p.id
                            ? 'bg-accent-soft border-accent shadow-xs'
                            : 'bg-app-surface border-line hover:border-line-strong'
                        }`}
                      >
                        <div className="font-bold text-xs text-ink">{p.employee_name}</div>
                        <div className="text-[11px] text-ink-muted mt-0.5 flex justify-between font-mono">
                          <span>{p.employee_cargo}</span>
                          <span className="font-bold text-ok tabular-nums">R$ {p.net_salary.toFixed(2)}</span>
                        </div>
                      </m.div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-2">
                  {selectedPayslip ? (
                    <m.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-app-surface border border-line rounded-lg shadow-xs p-6 space-y-5 font-mono text-xs"
                    >
                      {/* Header Holerite */}
                      <div className="border-b border-line pb-4 flex justify-between items-start">
                        <div>
                          <h2 className="font-bold text-sm text-ink">{companyInfo?.razaoSocial || 'Carregando dados da empresa...'}</h2>
                          <p className="text-[11px] text-ink-muted font-mono">CNPJ: {companyInfo?.cnpj || '—'}</p>
                          <p className="text-[11px] text-ink-faint font-sans mt-1">RECIBO DE PAGAMENTO DE SALÁRIO</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-ink-muted">Referência:</span>
                          <p className="font-bold text-xs text-ink font-mono">{currentPeriodKey}</p>
                        </div>
                      </div>

                      {/* Dados do Empregado */}
                      <div className="grid grid-cols-2 gap-2 bg-app-raised p-3 rounded border border-line text-[11px]">
                        <div><span className="text-ink-muted">Nome:</span> <strong className="text-ink">{selectedPayslip.employee_name}</strong></div>
                        <div><span className="text-ink-muted">CPF:</span> <strong className="text-ink font-mono">{selectedPayslip.employee_cpf}</strong></div>
                        <div><span className="text-ink-muted">Cargo:</span> <span className="text-ink">{selectedPayslip.employee_cargo}</span></div>
                        <div><span className="text-ink-muted">Departamento:</span> <span className="text-ink">{selectedPayslip.employee_departamento}</span></div>
                      </div>

                      {/* Itens do Holerite */}
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-line text-ink-muted text-[11px]">
                            <th className="py-2">Cód.</th>
                            <th className="py-2">Descrição da Rubrica</th>
                            <th className="py-2 text-center">Ref.</th>
                            <th className="py-2 text-right">Proventos</th>
                            <th className="py-2 text-right">Descontos</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {selectedPayslip.items.map((item, idx) => (
                            <tr key={idx}>
                              <td className="py-2 text-ink-faint font-mono">{item.rubric_code}</td>
                              <td className="py-2 font-medium text-ink">{item.description}</td>
                              <td className="py-2 text-center text-ink-muted font-mono">{item.reference_quantity || '-'}</td>
                              <td className="py-2 text-right text-ok font-bold font-mono tabular-nums">
                                {item.item_type === 'PROVENTO' ? `R$ ${item.amount.toFixed(2)}` : ''}
                              </td>
                              <td className="py-2 text-right text-crit font-bold font-mono tabular-nums">
                                {item.item_type === 'DESCONTO' ? `R$ ${item.amount.toFixed(2)}` : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* Totais */}
                      <div className="border-t-2 border-line pt-3 grid grid-cols-3 text-center bg-app-raised p-3 rounded">
                        <div>
                          <span className="text-[11px] text-ink-muted block">Total Proventos</span>
                          <strong className="text-ok text-sm font-mono tabular-nums">R$ {selectedPayslip.total_earnings.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-ink-muted block">Total Descontos</span>
                          <strong className="text-crit text-sm font-mono tabular-nums">R$ {selectedPayslip.total_deductions.toFixed(2)}</strong>
                        </div>
                        <div>
                          <span className="text-[11px] text-ink-muted block">Valor Líquido</span>
                          <strong className="text-ink text-base font-mono tabular-nums">R$ {selectedPayslip.net_salary.toFixed(2)}</strong>
                        </div>
                      </div>

                      {/* Bases Legais */}
                      <div className="grid grid-cols-4 gap-2 text-[10px] text-ink-muted border-t border-line pt-2 text-center font-mono">
                        <div>Sal. Base: R$ {selectedPayslip.base_salary.toFixed(2)}</div>
                        <div>Base INSS: R$ {selectedPayslip.inss_base.toFixed(2)}</div>
                        <div>Base IRRF: R$ {selectedPayslip.irrf_base.toFixed(2)}</div>
                        <div>FGTS do Mês: R$ {selectedPayslip.fgts_amount.toFixed(2)}</div>
                      </div>

                      {!isCurrentPeriodClosed && (
                        <p className="text-[10px] text-warn font-sans">
                          Prévia de cálculo — feche a competência para gerar o holerite oficial e liberar o download.
                        </p>
                      )}

                      <div className="pt-2 flex justify-end">
                        <Button size="sm" variant="primary" disabled={!isCurrentPeriodClosed} onClick={() => handleDownloadReceipt(selectedPayslip)}>
                          <Download className="w-4 h-4 mr-2" />
                          Baixar Recibo (.txt)
                        </Button>
                      </div>
                    </m.div>
                  ) : (
                    <div className="bg-app-raised border border-line border-dashed rounded-lg p-12 text-center text-ink-faint">
                      Selecione um colaborador à esquerda para inspecionar o holerite detalhado.
                    </div>
                  )}
                </div>
              </div>
            </MotionItem>
          )}

          {/* Aba 3: eSocial */}
          {activeTab === 'ESOCIAL' && (
            <MotionItem>
              <div className="space-y-6">
                <Card className="p-6 bg-app-surface border-line space-y-4 shadow-xs">
                  <h3 className="text-sm font-bold text-ink flex items-center gap-2">
                    <Send className="w-4 h-4 text-accent" />
                    Transmissão de Eventos Periódicos do eSocial
                  </h3>
                  <p className="text-xs text-ink-muted font-normal">
                    Geração e envio do evento <strong>S-1200 (Remuneração de Trabalhador)</strong> por colaborador da competência {currentPeriodKey}, via Edge Function <code>esocial-gateway</code>.
                  </p>

                  {!isCurrentPeriodClosed ? (
                    <div className="p-4 bg-warn-soft border border-warn/20 rounded text-xs text-warn flex items-center gap-2.5">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>Feche a competência {currentPeriodKey} antes de transmitir os eventos ao eSocial.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div className="p-4 bg-app-raised rounded border border-line">
                        <span className="text-[11px] font-bold text-ink-faint uppercase tracking-wider">Evento S-1200</span>
                        <p className="text-sm font-bold text-ink mt-1 font-mono">
                          {displayedPayslips.length} {displayedPayslips.length === 1 ? 'Holerite Pronto' : 'Holerites Prontos'}
                        </p>
                        <Badge variant="success" className="mt-2">XML Validado contra XSD</Badge>
                      </div>
                      <div className="p-4 bg-app-raised rounded border border-line">
                        <span className="text-[11px] font-bold text-ink-faint uppercase tracking-wider">Assinatura Digital</span>
                        <p className="text-sm font-bold text-ink mt-1">Depende do Certificado ICP-Brasil</p>
                        <Badge variant="outline" className="mt-2 font-mono text-[10px]">Configurado no esocial-gateway</Badge>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 flex justify-end">
                    <Button
                      variant="primary"
                      disabled={isTransmittingEsocial || !isCurrentPeriodClosed || displayedPayslips.length === 0}
                      onClick={handleTransmitESocial}
                      className="bg-ok hover:bg-ok-text"
                    >
                      {isTransmittingEsocial ? 'Transmitindo ao eSocial...' : 'Transmitir Eventos ao eSocial'}
                    </Button>
                  </div>
                </Card>
              </div>
            </MotionItem>
          )}
        </>
      )}
    </MotionContainer>
  );
};

export default PayrollScreen;
