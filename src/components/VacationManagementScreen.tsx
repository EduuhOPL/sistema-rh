import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  Calendar,
  AlertTriangle,
  FileText,
  CheckCircle2,
  Clock,
  Users,
  Sun,
  Download,
  ChevronRight,
  Plus,
  Filter,
  DollarSign,
  Check,
  X,
  FileCheck,
  Palmtree,
  ShieldAlert,
  Info,
  Building2,
  UserCheck
} from 'lucide-react';

type VacationTab = 'MINHAS_FERIAS' | 'CALENDARIO_EQUIPE' | 'GESTAO_RISCOS';

export interface VacationRequest {
  id: string;
  employeeName: string;
  department: string;
  avatar: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  abonoPecuniario: boolean;
  advanceThirteenth: boolean;
  status: 'PENDENTE' | 'APROVADO' | 'EM_GOZO' | 'CONCLUIDO' | 'RECUSADO';
  requestedAt: string;
}

export interface EmployeeVacationRisk {
  id: string;
  employeeName: string;
  department: string;
  avatar: string;
  periodoAquisitivoInicio: string;
  periodoConcessivoFim: string;
  diasSaldo: number;
  riskStatus: 'NORMAL' | 'ALERTA' | 'VENCIDO_DOBRO';
}

export const VacationManagementScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';
  const isGestor = profile?.role === 'GESTOR' || profile?.role === 'RH_ADMIN';

  // ----------------------------------------------------------------------------
  // ESTADOS DO MÓDULO DE GESTÃO DE FÉRIAS
  // ----------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState<VacationTab>('MINHAS_FERIAS');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Filtros da Gestão de Riscos
  const [riskFilter, setRiskFilter] = useState<string>('TODOS');
  const [deptFilter, setDeptFilter] = useState<string>('TODOS');

  // Modal de Solicitação de Férias
  const [requestModalOpen, setRequestModalOpen] = useState<boolean>(false);
  const [formData, setFormData] = useState({
    startDate: '',
    durationDays: 15,
    abonoPecuniario: false,
    advanceThirteenth: false,
  });

  // Modal de Aviso de PDF gerado
  const [pdfNoticeModalOpen, setPdfNoticeModalOpen] = useState<boolean>(false);
  const [selectedPdfDoc, setSelectedPdfDoc] = useState<{ title: string; employee: string; period: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  // Simulação de carregamento de dados
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  // ----------------------------------------------------------------------------
  // MOCK DE DADOS DE FÉRIAS DA EQUIPE E RISCOS CLT
  // ----------------------------------------------------------------------------
  const [myRequests, setMyRequests] = useState<VacationRequest[]>([
    {
      id: 'req-v1',
      employeeName: profile?.fullName || 'Eduardo Souza',
      department: 'Tecnologia da Informação',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      startDate: '2026-09-01',
      endDate: '2026-09-15',
      daysCount: 15,
      abonoPecuniario: true,
      advanceThirteenth: false,
      status: 'APROVADO',
      requestedAt: '2026-08-01',
    },
    {
      id: 'req-v2',
      employeeName: profile?.fullName || 'Eduardo Souza',
      department: 'Tecnologia da Informação',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      startDate: '2025-11-10',
      endDate: '2025-11-24',
      daysCount: 15,
      abonoPecuniario: false,
      advanceThirteenth: true,
      status: 'CONCLUIDO',
      requestedAt: '2025-10-05',
    },
  ]);

  const [teamRequests, setTeamRequests] = useState<VacationRequest[]>([
    {
      id: 'req-t1',
      employeeName: 'Beatriz Lima',
      department: 'Produto & Design',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
      startDate: '2026-08-01',
      endDate: '2026-08-15',
      daysCount: 15,
      abonoPecuniario: false,
      advanceThirteenth: false,
      status: 'EM_GOZO',
      requestedAt: '2026-07-01',
    },
    {
      id: 'req-t2',
      employeeName: 'Lucas Mendes',
      department: 'Financeiro',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
      startDate: '2026-09-10',
      endDate: '2026-09-30',
      daysCount: 20,
      abonoPecuniario: true,
      advanceThirteenth: true,
      status: 'PENDENTE',
      requestedAt: '2026-08-10',
    },
    {
      id: 'req-t3',
      employeeName: 'Mariana Oliveira',
      department: 'Recursos Humanos',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
      startDate: '2026-08-18',
      endDate: '2026-08-28',
      daysCount: 10,
      abonoPecuniario: true,
      advanceThirteenth: false,
      status: 'EM_GOZO',
      requestedAt: '2026-07-15',
    },
  ]);

  const [employeeRisks, setEmployeeRisks] = useState<EmployeeVacationRisk[]>([
    {
      id: 'rk-1',
      employeeName: 'Carlos Eduardo Silva',
      department: 'Tecnologia da Informação',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
      periodoAquisitivoInicio: '2024-09-01',
      periodoConcessivoFim: '2026-08-31',
      diasSaldo: 30,
      riskStatus: 'VENCIDO_DOBRO',
    },
    {
      id: 'rk-2',
      employeeName: 'Gabriel Torres',
      department: 'Tecnologia da Informação',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
      periodoAquisitivoInicio: '2024-10-15',
      periodoConcessivoFim: '2026-10-14',
      diasSaldo: 25,
      riskStatus: 'ALERTA',
    },
    {
      id: 'rk-3',
      employeeName: 'Ana Carolina Dias',
      department: 'Produto & Design',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
      periodoAquisitivoInicio: '2025-01-10',
      periodoConcessivoFim: '2027-01-09',
      diasSaldo: 15,
      riskStatus: 'NORMAL',
    },
  ]);

  // ----------------------------------------------------------------------------
  // MOTOR DE COMPLIANCE CLT DE FÉRIAS (ART. 134 & ART. 143 DA CLT)
  // ----------------------------------------------------------------------------
  const handleValidateAndSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.startDate) {
      showToast('Por favor, informe a data de início das férias.', 'error');
      return;
    }

    const start = new Date(formData.startDate + 'T00:00:00');
    const dayOfWeek = start.getDay(); // 0 = Domingo, 1 = Segunda, ..., 4 = Quinta, 5 = Sexta, 6 = Sábado

    // ARTIGO 134, § 3º DA CLT:
    // O início das férias não pode ocorrer nos 2 dias que antecedem feriado ou repouso semanal remunerado (Sábado/Domingo).
    // Ou seja, se o DSR for Sábado/Domingo, não pode iniciar Quinta-feira (4) nem Sexta-feira (5).
    if (dayOfWeek === 4 || dayOfWeek === 5) {
      showToast(
        'Violação da CLT (Art. 134, § 3º): O início das férias não pode ocorrer na Quinta ou Sexta-feira (2 dias antes do repouso semanal). Escolha de Segunda a Quarta-feira.',
        'error'
      );
      return;
    }

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      showToast('O início das férias não pode ocorrer em Sábado ou Domingo.', 'error');
      return;
    }

    // Validação de Fracionamento (Art. 134, § 1º)
    if (formData.durationDays < 5) {
      showToast('Violação da CLT (Art. 134, § 1º): Nenhum período de férias pode ser inferior a 5 dias corridos.', 'error');
      return;
    }

    // Calcula data de término
    const end = new Date(start);
    end.setDate(end.getDate() + formData.durationDays - 1);
    const endDateStr = end.toISOString().split('T')[0];

    const newReq: VacationRequest = {
      id: `req-new-${Date.now()}`,
      employeeName: profile?.fullName || 'Colaborador Solicitante',
      department: 'Tecnologia da Informação',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
      startDate: formData.startDate,
      endDate: endDateStr,
      daysCount: formData.durationDays,
      abonoPecuniario: formData.abonoPecuniario,
      advanceThirteenth: formData.advanceThirteenth,
      status: 'PENDENTE',
      requestedAt: new Date().toISOString().split('T')[0],
    };

    setMyRequests([newReq, ...myRequests]);
    setTeamRequests([newReq, ...teamRequests]);
    setRequestModalOpen(false);
    showToast('Solicitação de férias enviada com sucesso ao gestor!', 'success');
  };

  const handleApproveRequest = (id: string) => {
    setTeamRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'APROVADO' } : r))
    );
    showToast('Solicitação de férias aprovada com sucesso!', 'success');
  };

  const handleRejectRequest = (id: string) => {
    setTeamRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'RECUSADO' } : r))
    );
    showToast('Solicitação de férias recusada.', 'error');
  };

  const handleOpenPdfNotice = (employee: string, period: string) => {
    setSelectedPdfDoc({
      title: 'Aviso Prévio Oficial de Férias (Art. 135 CLT - 30 Dias Antecedência)',
      employee,
      period,
    });
    setPdfNoticeModalOpen(true);
  };

  // Filtragem da tabela de gestão de riscos
  const filteredRisks = employeeRisks.filter((item) => {
    const matchRisk = riskFilter === 'TODOS' || item.riskStatus === riskFilter;
    const matchDept = deptFilter === 'TODOS' || item.department === deptFilter;
    return matchRisk && matchDept;
  });

  return (
    <div className="space-y-6 font-sans text-slate-900 selection:bg-[#2563EB] selection:text-white pb-16">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* 1. HEADER EXECUTA E KPIS ESTRATÉGICOS */}
        <header className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-semibold text-[#1E1B4B] tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-indigo-50 text-[#2563EB] rounded-lg border border-indigo-100">
                <Palmtree className="w-5 h-5" />
              </span>
              <span>Gestão de Férias & Ausências</span>
            </h1>
            <p className="text-xs text-slate-500 font-normal">
              Controle de períodos aquisitivos, linha do tempo da equipe e conformidade com a CLT brasileira (Art. 134 e 143).
            </p>
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => setRequestModalOpen(true)}
            className="font-semibold flex items-center gap-2 shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>Solicitar Férias</span>
          </Button>
        </header>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div
            className={`p-4 rounded-xl border text-xs font-semibold flex justify-between items-center shadow-2xs ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <span className="flex items-center gap-2">
              {toast.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
              {toast.message}
            </span>
            <button onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600">✕</button>
          </div>
        )}

        {/* GRID DE 3 KPIS NO TOPO */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* KPI 1: MEU SALDO ATUAL */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Meu Saldo de Férias
              </span>
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <Sun className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#1E1B4B] tabular-nums tracking-tight">
                20 Dias
              </span>
              <Badge variant="success" size="sm" className="font-mono font-medium">
                8/12 Meses Concluídos
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500 font-normal">
              Período Aquisitivo Vigente: <strong className="text-slate-700">01/09/2025 - 31/08/2026</strong>
            </p>
          </Card>

          {/* KPI 2: ALERTAS DE RISCO DE DOBRA */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Risco de Férias em Dobro
              </span>
              <span className="p-2 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
                <ShieldAlert className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-amber-600 tabular-nums tracking-tight">
                1 Colaborador
              </span>
              <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                Ação Necessária
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-normal">
              Vencimento nos próximos 60 dias conforme prazo concessivo CLT.
            </p>
          </Card>

          {/* KPI 3: AUSENTES HOJE */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Ausentes Hoje em Férias
              </span>
              <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
                <Users className="w-4 h-4" />
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#1E1B4B] tabular-nums tracking-tight">
                2 Pessoas
              </span>
              <span className="text-xs font-mono font-medium text-slate-500">
                Beatriz L. & Mariana O.
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-normal">
              Retorno previsto para a próxima semana.
            </p>
          </Card>

        </section>

        {/* 2. NAVEGAÇÃO EM SUB-ABAS (TABS INTERNAS - ZERO EMOJI) */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-1.5 shadow-2xs flex items-center gap-1 overflow-x-auto text-xs font-medium">
          
          <button
            onClick={() => setActiveTab('MINHAS_FERIAS')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'MINHAS_FERIAS'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-400" />
            <span>Minhas Férias</span>
          </button>

          <button
            onClick={() => setActiveTab('CALENDARIO_EQUIPE')}
            className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'CALENDARIO_EQUIPE'
                ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4 text-blue-400" />
            <span>Calendário & Gantt da Equipe</span>
          </button>

          {isGestor && (
            <button
              onClick={() => setActiveTab('GESTAO_RISCOS')}
              className={`px-4 py-2.5 rounded-lg transition-all flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'GESTAO_RISCOS'
                  ? 'bg-[#1E1B4B] text-white shadow-2xs font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Gestão de Riscos & Aprovações (RH / DP)</span>
            </button>
          )}

        </div>

        {/* ========================================================================= */}
        {/* TAB 1: MINHAS FÉRIAS (VISÃO DO COLABORADOR) */}
        {/* ========================================================================= */}
        {activeTab === 'MINHAS_FERIAS' && (
          <div className="space-y-6">
            
            {/* CARD DE PROGRESSO DO PERÍODO AQUISITIVO */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-[#1E1B4B]">
                    Progresso do Período Aquisitivo Vigente
                  </h2>
                  <p className="text-xs text-slate-500 font-normal mt-0.5">
                    Acúmulo de dias de férias conforme os meses trabalhados no contrato.
                  </p>
                </div>

                <Badge variant="info" size="sm" className="font-mono self-start sm:self-auto">
                  Período: 01/09/2025 a 31/08/2026
                </Badge>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>8 Meses Concluídos (66.7%)</span>
                  <span className="font-mono text-[#2563EB]">20 Dias Adquiridos de 30</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                  <div className="h-full bg-[#2563EB] rounded-full transition-all duration-500" style={{ width: '66.7%' }} />
                </div>
              </div>
            </Card>

            {/* TABELA DE HISTÓRICO DE SOLICITAÇÕES */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#2563EB]" />
                  <span>Histórico das Minhas Solicitações</span>
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-medium bg-slate-50/50">
                      <th className="py-2.5 px-3">Período Solicitado</th>
                      <th className="py-2.5 px-3">Duração</th>
                      <th className="py-2.5 px-3">Abono Pecuniário (10 dias)</th>
                      <th className="py-2.5 px-3">1ª Parcela 13º</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
                    {myRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-3 font-mono font-medium text-slate-800">
                          {req.startDate} a {req.endDate}
                        </td>
                        <td className="py-3 px-3 font-mono">{req.daysCount} dias</td>
                        <td className="py-3 px-3">
                          {req.abonoPecuniario ? (
                            <Badge variant="success" size="sm">Sim (Vendido)</Badge>
                          ) : (
                            <span className="text-slate-400">Não</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {req.advanceThirteenth ? (
                            <Badge variant="info" size="sm">Sim (Adiantado)</Badge>
                          ) : (
                            <span className="text-slate-400">Não</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {req.status === 'APROVADO' && <Badge variant="success" size="sm">Aprovado</Badge>}
                          {req.status === 'PENDENTE' && <Badge variant="warning" size="sm">Pendente</Badge>}
                          {req.status === 'EM_GOZO' && <Badge variant="info" size="sm">Em Gozo</Badge>}
                          {req.status === 'CONCLUIDO' && <Badge variant="neutral" size="sm">Concluído</Badge>}
                          {req.status === 'RECUSADO' && <Badge variant="danger" size="sm">Recusado</Badge>}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => handleOpenPdfNotice(req.employeeName, `${req.startDate} a ${req.endDate}`)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5 text-slate-500" />
                            <span>PDF Recibo</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: CALENDÁRIO DA EQUIPE (LINHA DO TEMPO GANTT CHART VISUAL) */}
        {/* ========================================================================= */}
        {activeTab === 'CALENDARIO_EQUIPE' && (
          <div className="space-y-6">
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#2563EB]" />
                    <span>Linha do Tempo Visual de Férias da Equipe (Agosto 2026)</span>
                  </h2>
                  <p className="text-xs text-slate-500 font-normal mt-0.5">
                    Monitore ausências simultâneas para evitar desfalques operacionais nos departamentos.
                  </p>
                </div>
                <Badge variant="info" size="sm" className="font-mono self-start sm:self-auto">
                  Agosto / 2026
                </Badge>
              </div>

              {/* SIMULADOR DE GANTT CHART VISUAL DA EQUIPE */}
              <div className="space-y-4 pt-2">
                {/* Dias do Mês no Topo */}
                <div className="grid grid-cols-12 gap-1 text-[10px] font-mono font-semibold text-slate-400 border-b border-slate-100 pb-2 text-center">
                  <span>01-03</span>
                  <span>04-06</span>
                  <span>07-09</span>
                  <span>10-12</span>
                  <span>13-15</span>
                  <span>16-18</span>
                  <span>19-21</span>
                  <span>22-24</span>
                  <span>25-27</span>
                  <span>28-30</span>
                  <span>31</span>
                  <span>Status</span>
                </div>

                {/* Linha 1: Beatriz Lima */}
                <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src="https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250"
                        alt="Beatriz Lima"
                        className="w-6 h-6 rounded-full object-cover border border-slate-300"
                      />
                      <span className="font-semibold text-slate-800">Beatriz Lima</span>
                      <span className="text-[10px] text-slate-400">&bull; Produto & Design</span>
                    </div>
                    <span className="text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      01 a 15 de Agosto (15 dias)
                    </span>
                  </div>

                  {/* Barra de Tempo Visual */}
                  <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
                    <div className="absolute left-0 w-1/2 h-full bg-[#10B981] rounded-full" title="01 a 15 de Agosto" />
                  </div>
                </div>

                {/* Linha 2: Mariana Oliveira */}
                <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250"
                        alt="Mariana Oliveira"
                        className="w-6 h-6 rounded-full object-cover border border-slate-300"
                      />
                      <span className="font-semibold text-slate-800">Mariana Oliveira</span>
                      <span className="text-[10px] text-slate-400">&bull; Recursos Humanos</span>
                    </div>
                    <span className="text-[11px] font-mono text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                      18 a 28 de Agosto (10 dias)
                    </span>
                  </div>

                  {/* Barra de Tempo Visual */}
                  <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
                    <div className="absolute left-[55%] w-[35%] h-full bg-[#2563EB] rounded-full" title="18 a 28 de Agosto" />
                  </div>
                </div>

                {/* Linha 3: Lucas Mendes */}
                <div className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250"
                        alt="Lucas Mendes"
                        className="w-6 h-6 rounded-full object-cover border border-slate-300"
                      />
                      <span className="font-semibold text-slate-800">Lucas Mendes</span>
                      <span className="text-[10px] text-slate-400">&bull; Financeiro</span>
                    </div>
                    <span className="text-[11px] font-mono text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                      Solicitação Pendente (10 a 30 de Setembro)
                    </span>
                  </div>

                  {/* Barra de Tempo Visual Vazia neste mês */}
                  <div className="w-full h-3 bg-slate-200/60 rounded-full relative overflow-hidden">
                    <span className="text-[9px] font-mono text-slate-400 pl-2">Sem férias em Agosto</span>
                  </div>
                </div>

              </div>
            </Card>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: GESTÃO DE RISCOS & APROVAÇÕES (VISÃO DO RH / DP) */}
        {/* ========================================================================= */}
        {activeTab === 'GESTAO_RISCOS' && isGestor && (
          <div className="space-y-6">
            
            {/* PAINEL DE FILTROS E APROVAÇÃO DE RISCOS */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-500" />
                    <span>Controle de Riscos de Vencimento CLT e Aprovações</span>
                  </h2>
                  <p className="text-xs text-slate-500 font-normal mt-0.5">
                    Evite o pagamento de férias em dobro monitorando prazos concessivos expirando.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {/* Filtro por Risco */}
                  <select
                    value={riskFilter}
                    onChange={(e) => setRiskFilter(e.target.value)}
                    className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="TODOS">Todos os Riscos</option>
                    <option value="NORMAL">Status Normal</option>
                    <option value="ALERTA">Alerta de Vencimento</option>
                    <option value="VENCIDO_DOBRO">Vencido / Pagamento em Dobro</option>
                  </select>

                  {/* Filtro por Setor */}
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="TODOS">Todos os Setores</option>
                    <option value="Tecnologia da Informação">Tecnologia da Informação</option>
                    <option value="Produto & Design">Produto & Design</option>
                    <option value="Recursos Humanos">Recursos Humanos</option>
                  </select>
                </div>
              </div>

              {/* TABELA DE RISCOS CLT */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-medium bg-slate-50/50">
                      <th className="py-2.5 px-3">Colaborador</th>
                      <th className="py-2.5 px-3">Início Período Aquisitivo</th>
                      <th className="py-2.5 px-3">Fim Período Concessivo</th>
                      <th className="py-2.5 px-3">Saldo (Dias)</th>
                      <th className="py-2.5 px-3">Status de Risco</th>
                      <th className="py-2.5 px-3 text-right">Ação Oficial</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700 font-normal">
                    {filteredRisks.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <img
                              src={item.avatar}
                              alt={item.employeeName}
                              className="w-7 h-7 rounded-full object-cover border border-slate-300"
                            />
                            <div>
                              <span className="font-semibold text-slate-800 block">{item.employeeName}</span>
                              <span className="text-[10px] text-slate-400 block">{item.department}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono">{item.periodoAquisitivoInicio}</td>
                        <td className="py-3 px-3 font-mono text-slate-800 font-medium">{item.periodoConcessivoFim}</td>
                        <td className="py-3 px-3 font-mono font-bold text-[#2563EB]">{item.diasSaldo} dias</td>
                        <td className="py-3 px-3">
                          {item.riskStatus === 'VENCIDO_DOBRO' && (
                            <Badge variant="danger" size="sm" className="font-medium">
                              Vencido (Pago em Dobro)
                            </Badge>
                          )}
                          {item.riskStatus === 'ALERTA' && (
                            <Badge variant="warning" size="sm" className="font-medium">
                              Alerta (&lt;60 Dias)
                            </Badge>
                          )}
                          {item.riskStatus === 'NORMAL' && (
                            <Badge variant="success" size="sm" className="font-medium">
                              Prazo Regular
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => handleOpenPdfNotice(item.employeeName, `Aviso Prévia Concessivo (${item.periodoConcessivoFim})`)}
                            className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Gerar Aviso de Férias PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* FILA DE APROVAÇÃO DE SOLICITAÇÕES PENDENTES DA EQUIPE */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-sm font-semibold text-[#1E1B4B] flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <span>Central de Aprovação de Solicitações da Equipe</span>
                </h2>
              </div>

              <div className="space-y-3">
                {teamRequests.filter(r => r.status === 'PENDENTE').length === 0 ? (
                  <p className="text-xs text-slate-500 font-normal py-4 text-center">
                    Nenhuma solicitação de férias pendente para aprovação no momento.
                  </p>
                ) : (
                  teamRequests.filter(r => r.status === 'PENDENTE').map((req) => (
                    <div key={req.id} className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-3">
                        <img
                          src={req.avatar}
                          alt={req.employeeName}
                          className="w-10 h-10 rounded-full object-cover border border-slate-300"
                        />
                        <div>
                          <span className="font-semibold text-slate-800 text-sm block">{req.employeeName}</span>
                          <span className="text-[11px] text-slate-500 block">{req.department}</span>
                          <span className="text-[11px] font-mono text-[#2563EB] font-medium block mt-0.5">
                            Período: {req.startDate} a {req.endDate} ({req.daysCount} dias)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRejectRequest(req.id)}
                          className="text-rose-600 hover:bg-rose-50"
                        >
                          Recusar
                        </Button>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => handleApproveRequest(req.id)}
                        >
                          Aprovar Férias
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}

        {/* MODAL INTELIGENTE DE SOLICITAÇÃO DE FÉRIAS (COM SIMULADOR E REGRAS CLT) */}
        {requestModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleValidateAndSubmitRequest}
              className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-[#1E1B4B] flex items-center gap-2">
                  <Palmtree className="w-5 h-5 text-[#2563EB]" />
                  <span>Simulador e Solicitação de Férias CLT</span>
                </h3>
                <button type="button" onClick={() => setRequestModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="space-y-4 text-xs">
                
                {/* Data de Início */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Data Desejada de Início *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Obs: Pela CLT (Art. 134, § 3º), o início não pode ser na Quinta ou Sexta-feira.
                  </span>
                </div>

                {/* Quantidade de Dias */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantidade de Dias de Gozo *
                  </label>
                  <select
                    value={formData.durationDays}
                    onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value={30}>30 Dias Corridos (Período Integral)</option>
                    <option value={20}>20 Dias Corridos</option>
                    <option value={15}>15 Dias Corridos (1º Período Fracionado)</option>
                    <option value={10}>10 Dias Corridos</option>
                  </select>
                </div>

                {/* TOGGLES OPÇÕES CLT */}
                <div className="space-y-3 pt-2">
                  
                  {/* Abono Pecuniário (Venda de 10 dias) */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 block">Vender 10 dias de Férias (Abono Pecuniário)</span>
                      <span className="text-slate-500 text-[10px]">Art. 143 CLT — Converte 1/3 do período de férias em pagamento financeiro.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.abonoPecuniario}
                      onChange={(e) => setFormData({ ...formData, abonoPecuniario: e.target.checked })}
                      className="w-4 h-4 text-[#2563EB] rounded focus:ring-blue-500"
                    />
                  </div>

                  {/* Adiantamento do 13º Salário */}
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-800 block">Adiantar 1ª Parcela do 13º Salário</span>
                      <span className="text-slate-500 text-[10px]">Lei 4.749/65 — Pagamento de 50% da gratificação natalina nas férias.</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={formData.advanceThirteenth}
                      onChange={(e) => setFormData({ ...formData, advanceThirteenth: e.target.checked })}
                      className="w-4 h-4 text-[#2563EB] rounded focus:ring-blue-500"
                    />
                  </div>

                </div>

                {/* RESUMO SIMULADO */}
                <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-blue-900 space-y-1">
                  <span className="font-bold block">Resumo do Período Simulado:</span>
                  <div className="text-[11px] space-y-0.5 font-mono">
                    <div>Dias de Descanso: <strong>{formData.durationDays} dias</strong></div>
                    <div>Abono Pecuniário: <strong>{formData.abonoPecuniario ? '10 dias vendidos' : 'Não'}</strong></div>
                    <div>1ª Parcela 13º: <strong>{formData.advanceThirteenth ? 'Sim (Incluída)' : 'Não'}</strong></div>
                  </div>
                </div>

              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRequestModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Enviar Solicitação ao Gestor</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODAL DE VISUALIZAÇÃO / SIMULAÇÃO DE PDF DE RECIBO */}
        {pdfNoticeModalOpen && selectedPdfDoc && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-lg rounded-xl shadow-lg overflow-hidden p-6 space-y-4 text-slate-800">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-[#1E1B4B] flex items-center gap-2">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <span>Documento Oficial de Férias CLT (PDF)</span>
                </h3>
                <button onClick={() => setPdfNoticeModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs font-mono">
                <div className="font-bold text-slate-800 text-sm border-b border-slate-200 pb-1">
                  {selectedPdfDoc.title}
                </div>
                <div>Colaborador: <strong>{selectedPdfDoc.employee}</strong></div>
                <div>Período de Gozo: <strong>{selectedPdfDoc.period}</strong></div>
                <div>Status do Documento: <strong className="text-emerald-600">Gerado & Assinado Digitalmente</strong></div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs">
                O Aviso de Férias foi emitido com antecedência mínima de 30 dias conforme determina o Art. 135 da CLT.
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    setPdfNoticeModalOpen(false);
                    showToast('Download do PDF do Recibo iniciado!', 'success');
                  }}
                  className="px-4 py-2 bg-[#2563EB] text-white text-xs font-bold rounded-xl hover:bg-blue-700 flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Documento (PDF)</span>
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default VacationManagementScreen;
