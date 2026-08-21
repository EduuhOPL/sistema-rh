import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { ActiveTab } from './AppLayout';
import { AIPredictiveInsightsCard } from './analytics/AIPredictiveInsightsCard';
import { Card, Button, Badge, PageHeader, StatTile, SkeletonStatTile, SkeletonCard } from './ui';
import { AnimatePresence, m } from 'motion/react';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Clock,
  Calendar,
  Smile,
  Meh,
  Frown,
  SmilePlus,
  BatteryCharging,
  Check,
  ChevronRight,
  Sliders,
  X,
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
  { id: 'EXCELLENT', label: 'Excelente', icon: SmilePlus, activeColor: 'text-ok border-ok bg-ok-soft shadow-sm', bgColor: 'hover:bg-ok-soft' },
  { id: 'GOOD', label: 'Bem', icon: Smile, activeColor: 'text-accent border-accent bg-accent-soft shadow-sm', bgColor: 'hover:bg-accent-soft' },
  { id: 'NEUTRAL', label: 'Neutro', icon: Meh, activeColor: 'text-ink-muted border-line-strong bg-app-raised shadow-sm', bgColor: 'hover:bg-app-raised' },
  { id: 'TIRED', label: 'Cansado', icon: BatteryCharging, activeColor: 'text-warn border-warn bg-warn-soft shadow-sm', bgColor: 'hover:bg-warn-soft' },
  { id: 'STRESSED', label: 'Estressado', icon: Frown, activeColor: 'text-crit border-crit bg-crit-soft shadow-sm', bgColor: 'hover:bg-crit-soft' },
];

export const ExecutiveHomeDashboard: React.FC<ExecutiveHomeDashboardProps> = ({ onTabChange }) => {
  const { profile } = useAuth();
  const { dashboardWidgets, toggleWidget } = useUIStore();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('MES');
  const [selectedMood, setSelectedMood] = useState<MoodType | null>('GOOD');
  const [moodSubmitted, setMoodSubmitted] = useState<boolean>(false);
  const [approvedPendingIds, setApprovedPendingIds] = useState<string[]>([]);
  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState<boolean>(false);

  const isWidgetEnabled = (widgetId: string) => {
    const found = dashboardWidgets.find((w) => w.id === widgetId);
    return found ? found.enabled : true;
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 250);
    return () => clearTimeout(timer);
  }, []);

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

  const TEAM_EVENTS = [
    {
      name: 'Ana Carolina Dias',
      role: 'UX Designer',
      desc: 'Onboarding 75% concluído',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
      badgeVariant: 'success' as const,
    },
    {
      name: 'Carlos Eduardo Silva',
      role: 'Gerente de TI',
      desc: 'Aniversário Amanhã (14/Ago)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
      badgeVariant: 'info' as const,
    },
    {
      name: 'Gabriel Torres',
      role: 'Dev Fullstack',
      desc: 'Admissão em andamento',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
      badgeVariant: 'warning' as const,
    },
  ];

  const OVERTIME_DATA = [
    { dept: 'Tecnologia & TI', hours: 42, absences: 3, percentOvertime: 85, percentAbsence: 15 },
    { dept: 'Vendas & Comercial', hours: 28, absences: 8, percentOvertime: 65, percentAbsence: 35 },
    { dept: 'Operações & Logística', hours: 56, absences: 12, percentOvertime: 90, percentAbsence: 45 },
    { dept: 'Recursos Humanos', hours: 14, absences: 1, percentOvertime: 30, percentAbsence: 10 },
  ];

  return (
    <div className="space-y-6 font-sans text-ink pb-12">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* 1. HEADER COM SAUDAÇÃO E SELETOR DE PERÍODO */}
        <PageHeader
          title={`Olá, ${profile?.fullName || 'Usuário'}`}
          subtitle={`${getFormattedDate()} • Visão Geral de Gestão Integrativa de Pessoas`}
          badge={<Badge variant="info" size="sm">{roleLabel}</Badge>}
          actions={
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Seletor de Período */}
              <div className="flex items-center bg-app-raised p-0.5 rounded border border-line text-xs">
                {(['HOJE', 'SEMANA', 'MES'] as PeriodType[]).map((period) => (
                  <button
                    key={period}
                    onClick={() => setSelectedPeriod(period)}
                    className={`px-3 py-1 rounded-sm font-semibold transition-all ${
                      selectedPeriod === period
                        ? 'bg-app-surface text-accent shadow-sm'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {period === 'HOJE' ? 'Hoje' : period === 'SEMANA' ? 'Semana' : 'Mês'}
                  </button>
                ))}
              </div>

              {/* Personalizar Painel */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCustomizeModalOpen(true)}
                leftIcon={<Sliders className="w-3.5 h-3.5 text-ink-muted" />}
              >
                Personalizar
              </Button>

              {/* Bater Ponto */}
              <Button
                variant="success"
                size="sm"
                onClick={() => onTabChange('ponto')}
                leftIcon={<Clock className="w-3.5 h-3.5" />}
              >
                Bater Ponto
              </Button>
            </div>
          }
        />

        {/* 2. GRID DE KPIS EXECUTIVOS COM StatTile E SKELETON */}
        {isWidgetEnabled('kpi_metrics') && (
          <AnimatePresence mode="wait">
            {isLoading ? (
              <m.section
                key="skeleton-kpis"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                <SkeletonStatTile />
                <SkeletonStatTile />
                <SkeletonStatTile />
                <SkeletonStatTile />
              </m.section>
            ) : (
              <m.section
                key="real-kpis"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                <StatTile
                  label="Headcount Ativo"
                  value="151"
                  subtext="142 Presenciais/Híbridos • 9 Remotos"
                  icon={<Users className="w-4 h-4" />}
                  status="neutral"
                  trend={{ value: '3.2%', isPositive: true }}
                />
                <StatTile
                  label="Presença Hoje"
                  value="98.7%"
                  subtext="149 colaboradores bateram ponto"
                  icon={<CheckCircle2 className="w-4 h-4" />}
                  status="ok"
                  trend={{ value: '0.4%', isPositive: true }}
                />
                <StatTile
                  label="Banco de Horas"
                  value="+142h"
                  subtext="8 colaboradores acima do limite CLT"
                  icon={<Clock className="w-4 h-4" />}
                  status="warn"
                  trend={{ value: '12h', isPositive: false }}
                />
                <StatTile
                  label="Pendências RH / DP"
                  value="7"
                  subtext="Atestados, ajustes e admissões"
                  icon={<AlertTriangle className="w-4 h-4" />}
                  status="crit"
                />
              </m.section>
            )}
          </AnimatePresence>
        )}

        {/* 3. BLOCO DO TERMÔMETRO DE CLIMA & APROVAÇÕES PENDENTES */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* TERMÔMETRO DE CLIMA (eNPS RÁPIDO) */}
          {isWidgetEnabled('mood_tracker') && (
            <Card
              className="lg:col-span-1"
              header={
                <div className="flex items-center justify-between">
                  <span>Termômetro de Clima Hoje</span>
                  <span className="text-[11px] font-mono text-ink-muted">Anônimo</span>
                </div>
              }
            >
              <p className="text-xs text-ink-muted mb-4">
                Como você está se sentindo no seu dia de trabalho hoje?
              </p>

              <div className="grid grid-cols-5 gap-1.5">
                {MOOD_OPTIONS.map((mood) => {
                  const Icon = mood.icon;
                  const isSelected = selectedMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      onClick={() => handleMoodSelect(mood.id)}
                      className={`p-2 rounded border flex flex-col items-center justify-center gap-1 transition-all ${
                        isSelected
                          ? mood.activeColor
                          : `border-line bg-app-surface text-ink-muted ${mood.bgColor}`
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="text-[9.5px] font-semibold">{mood.label}</span>
                    </button>
                  );
                })}
              </div>

              {moodSubmitted && (
                <div className="mt-4 p-2.5 bg-ok-soft border border-ok/20 rounded text-xs text-ok flex items-center gap-2">
                  <Check className="w-4 h-4 text-ok flex-shrink-0" />
                  <span>Obrigado pelo feedback! Seu humor foi computado com sucesso.</span>
                </div>
              )}
            </Card>
          )}

          {/* CENTRAL DE APROVAÇÕES PENDENTES */}
          {isWidgetEnabled('pending_approvals') && (
            <Card
              className="lg:col-span-2"
              header={
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>Central de Aprovações Rápidas</span>
                    <Badge variant="warning" size="sm">
                      {PENDING_REQUESTS.filter((r) => !approvedPendingIds.includes(r.id)).length} Pendentes
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onTabChange('aprovacoes')}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    Ver Todas
                  </Button>
                </div>
              }
            >
              <div className="space-y-3">
                {PENDING_REQUESTS.map((req) => {
                  const isApproved = approvedPendingIds.includes(req.id);
                  return (
                    <div
                      key={req.id}
                      className={`p-3 rounded border transition-all flex items-center justify-between gap-3 ${
                        isApproved
                          ? 'bg-ok-soft/40 border-ok/30 opacity-60'
                          : 'bg-app-raised border-line hover:border-line-strong'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={req.avatar}
                          alt={req.user}
                          className="w-9 h-9 rounded-full object-cover border border-line flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-ink truncate">{req.user}</span>
                            <span className="text-[10px] text-ink-faint hidden sm:inline font-mono">
                              ({req.role})
                            </span>
                          </div>
                          <p className="text-[11px] text-ink-muted truncate mt-0.5">{req.detail}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isApproved ? (
                          <Badge variant="success" size="sm">
                            Aprovado
                          </Badge>
                        ) : (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onTabChange('aprovacoes')}
                            >
                              Detalhes
                            </Button>
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => handleQuickApprove(req.id)}
                            >
                              Aprovar
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

        </div>

        {/* 4. INSIGHTS PREDITIVOS DE IA & ANÁLISE DE HORAS EXTRAS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* INSIGHTS DE IA */}
          {isWidgetEnabled('ai_insights') && (
            <div className="lg:col-span-2">
              <AIPredictiveInsightsCard onTabChange={onTabChange} />
            </div>
          )}

          {/* ANIVERSARIANTES & COMUNICADOS */}
          {isWidgetEnabled('birthdays_announcements') && (
            <Card
              className="lg:col-span-1"
              header={
                <div className="flex items-center justify-between">
                  <span>Destaques da Equipe</span>
                  <Calendar className="w-4 h-4 text-ink-muted" />
                </div>
              }
            >
              <div className="space-y-3">
                {TEAM_EVENTS.map((evt, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-3 p-2.5 rounded bg-app-raised border border-line">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={evt.avatar}
                        alt={evt.name}
                        className="w-8 h-8 rounded-full object-cover border border-line flex-shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-ink block truncate">{evt.name}</span>
                        <span className="text-[11px] text-ink-muted block truncate">{evt.desc}</span>
                      </div>
                    </div>
                    <Badge variant={evt.badgeVariant} size="sm">
                      {evt.role.split(' ')[0]}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}

        </div>

        {/* 5. DISTRIBUIÇÃO DE HORAS EXTRAS POR DEPARTAMENTO */}
        <Card
          header={
            <div className="flex items-center justify-between">
              <span>Distribuição de Horas Extras & Absenteísmo</span>
              <span className="text-xs font-mono text-ink-muted">Mês Atual (Agosto 2026)</span>
            </div>
          }
        >
          <div className="space-y-4">
            {OVERTIME_DATA.map((d, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-ink">{d.dept}</span>
                  <div className="flex items-center gap-4 text-[11px] font-mono tabular-nums text-ink-muted">
                    <span className="text-warn font-semibold">+{d.hours}h extras</span>
                    <span>{d.absences} ausências</span>
                  </div>
                </div>
                <div className="w-full bg-app-raised h-2 rounded-full overflow-hidden flex">
                  <div
                    className="bg-warn h-full transition-all"
                    style={{ width: `${d.percentOvertime}%` }}
                    title={`${d.hours}h extras`}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

      </div>

      {/* MODAL DE PERSONALIZAÇÃO DE WIDGETS */}
      {isCustomizeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-app-surface border border-line rounded-2xl p-6 shadow-lg space-y-5">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h3 className="text-base font-bold text-ink">Personalizar Painel Executivo</h3>
                <p className="text-xs text-ink-muted">Selecione os blocos visíveis na sua tela inicial</p>
              </div>
              <button
                onClick={() => setIsCustomizeModalOpen(false)}
                className="text-ink-faint hover:text-ink p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {dashboardWidgets.map((w) => (
                <label
                  key={w.id}
                  className="flex items-center justify-between p-3 bg-app-raised border border-line rounded cursor-pointer hover:border-line-strong transition-colors"
                >
                  <span className="text-xs font-semibold text-ink">{w.label}</span>
                  <input
                    type="checkbox"
                    checked={w.enabled}
                    onChange={() => toggleWidget(w.id)}
                    className="w-4 h-4 rounded text-accent focus:ring-accent border-line"
                  />
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-line flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setIsCustomizeModalOpen(false)}>
                Concluir
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
