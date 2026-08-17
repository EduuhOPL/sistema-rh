import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { ActiveTab } from './AppLayout';
import { AIPredictiveInsightsCard } from './analytics/AIPredictiveInsightsCard';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  Search,
  Calendar,
  BarChart3,
  FolderArchive,
  Network,
  FileText,
  Smile,
  Meh,
  Frown,
  SmilePlus,
  BatteryCharging,
  Check,
  ChevronRight,
  UserPlus,
  FileCheck,
  Sparkles
} from 'lucide-react';

interface ExecutiveHomeDashboardProps {
  onTabChange: (tab: ActiveTab) => void;
}

type MoodType = 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'TIRED' | 'STRESSED';
type PeriodType = 'HOJE' | 'SEMANA' | 'MES';

const MOOD_OPTIONS: Array<{
  id: MoodType;
  label: string;
  icon: React.ElementType;
  activeColor: string;
  bgColor: string;
}> = [
  { id: 'EXCELLENT', label: 'Excelente', icon: SmilePlus, activeColor: 'text-emerald-600 border-emerald-500 bg-emerald-50 shadow-2xs', bgColor: 'hover:bg-emerald-50/50' },
  { id: 'GOOD', label: 'Bem', icon: Smile, activeColor: 'text-blue-600 border-blue-500 bg-blue-50 shadow-2xs', bgColor: 'hover:bg-blue-50/50' },
  { id: 'NEUTRAL', label: 'Neutro', icon: Meh, activeColor: 'text-slate-600 border-slate-400 bg-slate-100 shadow-2xs', bgColor: 'hover:bg-slate-100/50' },
  { id: 'TIRED', label: 'Cansado', icon: BatteryCharging, activeColor: 'text-amber-600 border-amber-500 bg-amber-50 shadow-2xs', bgColor: 'hover:bg-amber-50/50' },
  { id: 'STRESSED', label: 'Estressado', icon: Frown, activeColor: 'text-rose-600 border-rose-500 bg-rose-50 shadow-2xs', bgColor: 'hover:bg-rose-50/50' },
];

export const ExecutiveHomeDashboard: React.FC<ExecutiveHomeDashboardProps> = ({ onTabChange }) => {
  const { profile } = useAuth();
  const toggleCommandPalette = useUIStore((s) => s.toggleCommandPalette);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('MES');
  const [selectedMood, setSelectedMood] = useState<MoodType | null>('GOOD');
  const [moodSubmitted, setMoodSubmitted] = useState<boolean>(false);
  const [approvedPendingIds, setApprovedPendingIds] = useState<string[]>([]);

  // Simulação de tempo de carregamento elegante (Skeleton Loading)
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 400);
    return () => clearTimeout(timer);
  }, []);

  // Formatação de Data em Português
  const getFormattedDate = () => {
    const date = new Date();
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    };
    const str = date.toLocaleDateString('pt-BR', options);
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const roleLabel =
    profile?.role === 'RH_ADMIN'
      ? 'Administrador RH'
      : profile?.role === 'GESTOR'
      ? 'Gestor de Equipe'
      : 'Colaborador';

  const handleMoodSelect = (mood: MoodType) => {
    setSelectedMood(mood);
    setMoodSubmitted(true);
  };

  const handleQuickApprove = (id: string) => {
    setApprovedPendingIds((prev) => [...prev, id]);
  };

  // Mock de Aprovações Pendentes do Gestor
  const PENDING_REQUESTS = [
    {
      id: 'req-01',
      user: 'Beatriz Lima',
      role: 'UX Designer',
      type: 'Atestado Médico',
      detail: 'Atestado de 1 dia (CID10 J11)',
      date: 'Hoje, 09:15',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
    },
    {
      id: 'req-02',
      user: 'Lucas Mendes',
      role: 'Analista Financeiro',
      type: 'Ajuste de Ponto',
      detail: 'Esquecimento de marcação na saída (18:00)',
      date: 'Ontem',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    },
    {
      id: 'req-03',
      user: 'Eduardo Souza',
      role: 'Dev Fullstack',
      type: 'Banco de Horas',
      detail: 'Solicitação de folga compensatória',
      date: '12 de Ago',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    },
  ];

  // Mock de Aniversariantes & Onboarding
  const TEAM_EVENTS = [
    {
      name: 'Ana Carolina Dias',
      role: 'UX Designer',
      desc: 'Onboarding 75% concluído',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
      tagColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      name: 'Carlos Eduardo Silva',
      role: 'Gerente de TI',
      desc: 'Aniversário Amanhã (14/Ago)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
      tagColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      name: 'Gabriel Torres',
      role: 'Dev Fullstack',
      desc: 'Admissão em andamento',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
      tagColor: 'bg-blue-50 text-blue-700 border-blue-200',
    },
  ];

  // Mock de dados do gráfico de horas extras e faltas por departamento
  const OVERTIME_DATA = [
    { dept: 'Tecnologia & TI', hours: 42, absences: 3, percentOvertime: 85, percentAbsence: 15 },
    { dept: 'Vendas & Comercial', hours: 28, absences: 8, percentOvertime: 65, percentAbsence: 35 },
    { dept: 'Operações & Logística', hours: 56, absences: 12, percentOvertime: 90, percentAbsence: 45 },
    { dept: 'Recursos Humanos', hours: 14, absences: 1, percentOvertime: 30, percentAbsence: 10 },
  ];

  return (
    <div className="space-y-6 font-sans text-slate-900 selection:bg-[#2563EB] selection:text-white pb-12">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* 1. HEADER COM SAUDAÇÃO E TIPOGRAFIA EQUILIBRADA */}
        <header className="bg-white border border-slate-200/80 rounded-xl p-5 sm:p-6 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-semibold text-[#1E1B4B] tracking-tight">
                Olá, {profile?.fullName || 'Usuário'}
              </h1>
              <Badge variant="info" size="sm" className="font-medium">
                {roleLabel}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-2 font-normal flex-wrap">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{getFormattedDate()}</span>
              <span>&bull;</span>
              <span className="text-slate-600">Visão Geral do RH Corporativo</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Seletor de Período */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs">
              <button
                onClick={() => setSelectedPeriod('HOJE')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  selectedPeriod === 'HOJE' ? 'bg-white text-[#2563EB] shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hoje
              </button>
              <button
                onClick={() => setSelectedPeriod('SEMANA')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  selectedPeriod === 'SEMANA' ? 'bg-white text-[#2563EB] shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semana
              </button>
              <button
                onClick={() => setSelectedPeriod('MES')}
                className={`px-3 py-1 rounded-lg font-medium transition-all ${
                  selectedPeriod === 'MES' ? 'bg-white text-[#2563EB] shadow-2xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Mês
              </button>
            </div>

            {/* Atalho Cmd + K */}
            <button
              onClick={() => toggleCommandPalette()}
              className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 rounded-xl text-xs text-slate-600 font-medium flex items-center gap-2 transition-all shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Buscar no sistema...</span>
              <kbd className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[10px] font-mono text-slate-500 shadow-2xs">
                ⌘K
              </kbd>
            </button>

            {/* Botão de Registro Rápido de Ponto */}
            <Button
              variant="success"
              size="md"
              onClick={() => onTabChange('ponto')}
              className="font-semibold flex items-center gap-2 shadow-2xs"
            >
              <Clock className="w-4 h-4" />
              <span>Bater Ponto Agora</span>
            </Button>
          </div>
        </header>

        {/* 2. GRID DE KPIS EXECUTIVOS (4 CARDS COM PESOS TIPOGRÁFICOS SUAVES) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* KPI 1: Headcount Ativo */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-3">
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-8 bg-slate-200 rounded w-3/4" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Headcount Ativo
                  </span>
                  <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                    <Users className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-[#1E1B4B] tabular-nums tracking-tight">
                    151
                  </span>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    +3.2%
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>142 Presenciais/Híbridos</span>
                  <span>9 Remotos</span>
                </div>
              </>
            )}
          </Card>

          {/* KPI 2: Taxa de Presença Hoje */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-3">
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-8 bg-slate-200 rounded w-3/4" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Presença Hoje
                  </span>
                  <span className="p-2 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-[#1E1B4B] tabular-nums tracking-tight">
                    94.0%
                  </span>
                  <span className="text-xs font-mono font-medium text-slate-600">
                    142 / 151
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden flex">
                    <div className="h-full bg-[#10B981]" style={{ width: '91.3%' }} title="No horário" />
                    <div className="h-full bg-amber-400" style={{ width: '2.7%' }} title="Atraso curto (<15m)" />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                    <span>138 No Horário</span>
                    <span>4 Atrasos (&lt;15m)</span>
                  </div>
                </div>
              </>
            )}
          </Card>

          {/* KPI 3: Ponto & Pendências */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-3">
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-8 bg-slate-200 rounded w-3/4" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    Pendências de Ponto
                  </span>
                  <span className="p-2 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-amber-600 tabular-nums tracking-tight">
                    5
                  </span>
                  <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    Ação Necessária
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>3 Atestados Médicos</span>
                  <span>2 Ajustes</span>
                </div>
              </>
            )}
          </Card>

          {/* KPI 4: Clima / eNPS da Empresa */}
          <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-3">
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/2" />
                <div className="h-8 bg-slate-200 rounded w-3/4" />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                    eNPS Corporativo
                  </span>
                  <span className="p-2 bg-indigo-50 text-[#2563EB] rounded-lg border border-indigo-100">
                    <TrendingUp className="w-4 h-4" />
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-[#1E1B4B] tabular-nums tracking-tight">
                    +68
                  </span>
                  <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    Excelente
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
                  <span>74% Promotores</span>
                  <span>20% Neutros</span>
                </div>
              </>
            )}
          </Card>

        </section>

        {/* 3. SEÇÃO PRINCIPAL EM 2 COLUNAS (8/12 ESQUERDA e 4/12 DIREITA) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* COLUNA ESQUERDA (8/12 - COPILOT IA, ANÁLISES E ATALHOS) */}
          <div className="lg:col-span-8 space-y-6">

            {/* A. COPILOT IA PREDICTIVE INSIGHTS */}
            <AIPredictiveInsightsCard />

            {/* B. VISÃO GERAL DE HORAS EXTRAS E ABSENTEÍSMO */}
            <Card className="p-6 border-slate-200/80 rounded-xl shadow-2xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-semibold text-[#1E1B4B] tracking-tight flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#2563EB]" />
                    <span>Horas Extras & Absenteísmo por Setor</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 font-normal">
                    Métricas consolidadas de horas excedentes vs faltas registradas.
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                    <span>Horas Extras</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span>Faltas</span>
                  </span>
                </div>
              </div>

              {/* Gráfico de Barras Relacionais */}
              <div className="space-y-4 pt-1">
                {OVERTIME_DATA.map((item, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{item.dept}</span>
                      <span className="font-mono text-slate-600">
                        <span className="text-[#2563EB] font-semibold">{item.hours}h HE</span> &bull;{' '}
                        <span className="text-rose-600 font-semibold">{item.absences} faltas</span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex gap-1">
                      <div
                        className="h-full bg-[#2563EB] rounded-l-full transition-all duration-500"
                        style={{ width: `${item.percentOvertime}%` }}
                        title={`${item.hours}h de horas extras`}
                      />
                      <div
                        className="h-full bg-rose-500 rounded-r-full transition-all duration-500"
                        style={{ width: `${item.percentAbsence}%` }}
                        title={`${item.absences} faltas no mês`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* C. MÓDULO DE ACESSOS RÁPIDOS */}
            <div className="space-y-3">
              <h2 className="text-[11px] font-medium text-slate-500 uppercase tracking-wide">
                Módulos Estratégicos de Gestão
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  onClick={() => onTabChange('documentos')}
                  className="p-4 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-[#2563EB] rounded-xl shadow-2xs hover:shadow-xs transition-all text-left group space-y-2"
                >
                  <div className="w-9 h-9 bg-blue-50 text-[#2563EB] rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <FolderArchive className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-medium text-slate-800 group-hover:text-[#2563EB] transition-colors">
                      Prontuário Digital
                    </h3>
                    <p className="text-[10px] text-slate-500">Documentos e ASO</p>
                  </div>
                </button>

                <button
                  onClick={() => onTabChange('organograma')}
                  className="p-4 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-[#2563EB] rounded-xl shadow-2xs hover:shadow-xs transition-all text-left group space-y-2"
                >
                  <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Network className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-medium text-slate-800 group-hover:text-[#2563EB] transition-colors">
                      Organograma
                    </h3>
                    <p className="text-[10px] text-slate-500">Canvas Interativo</p>
                  </div>
                </button>

                <button
                  onClick={() => onTabChange('desempenho-pdi')}
                  className="p-4 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-[#2563EB] rounded-xl shadow-2xs hover:shadow-xs transition-all text-left group space-y-2"
                >
                  <div className="w-9 h-9 bg-rose-50 text-rose-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-medium text-slate-800 group-hover:text-[#2563EB] transition-colors">
                      Matriz 9-Box
                    </h3>
                    <p className="text-[10px] text-slate-500">Avaliação & PDI</p>
                  </div>
                </button>

                <button
                  onClick={() => onTabChange('relatorios')}
                  className="p-4 bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-[#2563EB] rounded-xl shadow-2xs hover:shadow-xs transition-all text-left group space-y-2"
                >
                  <div className="w-9 h-9 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-xs font-medium text-slate-800 group-hover:text-[#2563EB] transition-colors">
                      Relatório AEJ
                    </h3>
                    <p className="text-[10px] text-slate-500">Portaria 671 MTP</p>
                  </div>
                </button>
              </div>
            </div>

          </div>

          {/* COLUNA DIREITA (4/12 - APROVAÇÕES, COMUNIDADE E HUMOR) */}
          <div className="lg:col-span-4 space-y-6">

            {/* A. CENTRAL DE AÇÕES RÁPIDAS & PENDÊNCIAS */}
            <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-[11px] font-medium text-slate-500 uppercase tracking-wide flex items-center gap-2">
                  <FileCheck className="w-4 h-4 text-amber-500" />
                  <span>Central de Aprovações</span>
                </h2>
                <button
                  onClick={() => onTabChange('aprovacoes')}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline flex items-center gap-0.5"
                >
                  <span>Ver todas (5)</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-3">
                {PENDING_REQUESTS.map((req) => {
                  const isApproved = approvedPendingIds.includes(req.id);

                  return (
                    <div
                      key={req.id}
                      className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl space-y-2 text-xs transition-all hover:bg-slate-50"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2">
                          <img
                            src={req.avatar}
                            alt={req.user}
                            className="w-7 h-7 rounded-full object-cover border border-slate-300"
                          />
                          <div>
                            <span className="font-semibold text-slate-800 block">{req.user}</span>
                            <span className="text-[10px] text-slate-500 block">{req.role} &bull; {req.type}</span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{req.date}</span>
                      </div>

                      <p className="text-[11px] text-slate-600 bg-white p-2 rounded-lg border border-slate-200/60 font-normal">
                        {req.detail}
                      </p>

                      <div className="flex justify-end gap-2 pt-1">
                        {isApproved ? (
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" />
                            Aprovado
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() => onTabChange('aprovacoes')}
                              className="px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                              Detalhes
                            </button>
                            <button
                              onClick={() => handleQuickApprove(req.id)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                            >
                              <Check className="w-3 h-3" />
                              Aprovar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* B. ANIVERSARIANTES & BOAS-VINDAS DO MÊS */}
            <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h2 className="text-[11px] font-medium text-slate-500 uppercase tracking-wide flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-indigo-600" />
                  <span>Comunidade & Onboarding</span>
                </h2>
              </div>

              <div className="space-y-3">
                {TEAM_EVENTS.map((evt, idx) => (
                  <div key={idx} className="p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={evt.avatar}
                        alt={evt.name}
                        className="w-7 h-7 rounded-full object-cover border border-slate-300"
                      />
                      <div>
                        <span className="font-semibold text-slate-800 block">{evt.name}</span>
                        <span className="text-[10px] text-slate-500 block">{evt.role}</span>
                      </div>
                    </div>
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-md border ${evt.tagColor}`}>
                      {evt.desc}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* C. TERMÔMETRO DE HUMOR INTERATIVO DO DIA */}
            <Card className="p-5 border-slate-200/80 rounded-xl shadow-2xs space-y-4 bg-gradient-to-br from-white to-blue-50/20">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h2 className="text-[11px] font-medium text-slate-500 uppercase tracking-wide flex items-center gap-2">
                  <Smile className="w-4 h-4 text-[#2563EB]" />
                  <span>Termômetro de Humor do Dia</span>
                </h2>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-slate-600 font-normal">
                  Como você está se sentindo no trabalho hoje?
                </p>
                <p className="text-[10px] text-slate-400 font-mono">
                  88% da equipe está se sentindo Bem ou Excelente hoje.
                </p>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {MOOD_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = selectedMood === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleMoodSelect(item.id)}
                      className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                        isSelected ? item.activeColor : `bg-white border-slate-200 text-slate-600 ${item.bgColor}`
                      }`}
                      title={item.label}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[9px] font-medium tracking-tight truncate w-full text-center">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {moodSubmitted && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-[11px] font-medium text-center flex items-center justify-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Obrigado! Seu registro diário de humor foi salvo.</span>
                </div>
              )}
            </Card>

          </div>

        </section>

      </div>
    </div>
  );
};

export default ExecutiveHomeDashboard;
