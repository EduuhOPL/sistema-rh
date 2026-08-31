import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useUIStore } from '../store/useUIStore';
import { AIPredictiveInsightsCard } from './analytics/AIPredictiveInsightsCard';
import { Card, Button, Badge, PageHeader, StatTile, SkeletonStatTile, MotionContainer, MotionItem, MotionCard } from './ui';
import { AnimatePresence, m } from 'motion/react';
import {
  Users,
  CheckCircle2,
  AlertTriangle,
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
} from 'lucide-react';

type MoodType = 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'TIRED' | 'STRESSED';
type PeriodType = 'HOJE' | 'SEMANA' | 'MES';

const MOOD_OPTIONS: Array<{
  id: MoodType;
  label: string;
  icon: React.ElementType;
  activeColor: string;
  bgColor: string;
}> = [
  { id: 'EXCELLENT', label: 'Excelente', icon: SmilePlus, activeColor: 'text-ok border-ok bg-ok-soft shadow-xs', bgColor: 'hover:bg-ok-soft' },
  { id: 'GOOD', label: 'Bem', icon: Smile, activeColor: 'text-accent border-accent bg-accent-soft shadow-xs', bgColor: 'hover:bg-accent-soft' },
  { id: 'NEUTRAL', label: 'Neutro', icon: Meh, activeColor: 'text-ink-muted border-line-strong bg-app-raised shadow-xs', bgColor: 'hover:bg-app-raised' },
  { id: 'TIRED', label: 'Cansado', icon: BatteryCharging, activeColor: 'text-warn border-warn bg-warn-soft shadow-xs', bgColor: 'hover:bg-warn-soft' },
  { id: 'STRESSED', label: 'Estressado', icon: Frown, activeColor: 'text-crit border-crit bg-crit-soft shadow-xs', bgColor: 'hover:bg-crit-soft' },
];

export const ExecutiveHomeDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { dashboardWidgets } = useUIStore();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('MES');
  const [selectedMood, setSelectedMood] = useState<MoodType | null>('GOOD');
  const [moodSubmitted, setMoodSubmitted] = useState<boolean>(false);
  const [approvedPendingIds, setApprovedPendingIds] = useState<string[]>([]);
  const [, setIsCustomizeModalOpen] = useState<boolean>(false);

  const isWidgetEnabled = (widgetId: string) => {
    const found = dashboardWidgets.find((w) => w.id === widgetId);
    return found ? found.enabled : true;
  };

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 200);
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
      detail: 'Atestado de 1 dia (CID10 J11)',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
    },
    {
      id: 'req-02',
      user: 'Lucas Mendes',
      role: 'Analista Financeiro',
      detail: 'Esquecimento de marcação na saída (18:00)',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
    },
    {
      id: 'req-03',
      user: 'Eduardo Souza',
      role: 'Dev Fullstack',
      detail: 'Solicitação de folga compensatória',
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
    { dept: 'Tecnologia & TI', hours: 42, absences: 3, percentOvertime: 85 },
    { dept: 'Vendas & Comercial', hours: 28, absences: 8, percentOvertime: 65 },
    { dept: 'Operações & Logística', hours: 56, absences: 12, percentOvertime: 90 },
    { dept: 'Recursos Humanos', hours: 14, absences: 1, percentOvertime: 30 },
  ];

  return (
    <MotionContainer className="space-y-6 font-sans text-ink pb-12">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* 1. HEADER COM SAUDAÇÃO E SELETOR DE PERÍODO */}
        <MotionItem>
          <PageHeader
            title={`Olá, ${profile?.fullName || 'Usuário'}`}
            subtitle={`${getFormattedDate()} • Painel Operacional & Indicadores de Pessoas`}
            badge={<Badge variant="info" size="sm">{roleLabel}</Badge>}
            actions={
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Seletor de Período */}
                <div className="flex items-center bg-app-surface p-0.5 rounded border border-line text-xs shadow-xs">
                  {(['HOJE', 'SEMANA', 'MES'] as PeriodType[]).map((period) => (
                    <button
                      key={period}
                      onClick={() => setSelectedPeriod(period)}
                      className={`px-3 py-1 rounded-sm font-semibold transition-all ${
                        selectedPeriod === period
                          ? 'bg-accent text-white shadow-xs'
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
                  onClick={() => navigate('/ponto')}
                  leftIcon={<Clock className="w-3.5 h-3.5" />}
                >
                  Bater Ponto
                </Button>
              </div>
            }
          />
        </MotionItem>

        {/* 2. GRID DE KPIS EXECUTIVOS COM StatTile E SKELETON */}
        {isWidgetEnabled('kpi_metrics') && (
          <MotionItem>
            <AnimatePresence mode="wait">
              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <SkeletonStatTile />
                  <SkeletonStatTile />
                  <SkeletonStatTile />
                  <SkeletonStatTile />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <MotionCard isInteractive>
                    <StatTile
                      label="Headcount Ativo"
                      value="151"
                      subtext="142 Presenciais/Híbridos • 9 Remotos"
                      icon={<Users className="w-4 h-4" />}
                      status="neutral"
                      trend={{ value: '3.2%', isPositive: true }}
                    />
                  </MotionCard>
                  <MotionCard isInteractive>
                    <StatTile
                      label="Presença Hoje"
                      value="98.7%"
                      subtext="149 colaboradores registraram jornada"
                      icon={<CheckCircle2 className="w-4 h-4" />}
                      status="ok"
                      trend={{ value: '0.4%', isPositive: true }}
                    />
                  </MotionCard>
                  <MotionCard isInteractive>
                    <StatTile
                      label="Banco de Horas Líquido"
                      value="+142h"
                      subtext="8 colaboradores acima do limite CLT"
                      icon={<Clock className="w-4 h-4" />}
                      status="warn"
                      trend={{ value: '12h', isPositive: false }}
                    />
                  </MotionCard>
                  <MotionCard isInteractive>
                    <StatTile
                      label="Aprovações Pendentes"
                      value="7"
                      subtext="Atestados médicos e ajustes pendentes"
                      icon={<AlertTriangle className="w-4 h-4" />}
                      status="crit"
                    />
                  </MotionCard>
                </div>
              )}
            </AnimatePresence>
          </MotionItem>
        )}

        {/* 3. BLOCO DO TERMÔMETRO DE CLIMA & APROVAÇÕES PENDENTES */}
        <MotionItem>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* TERMÔMETRO DE CLIMA (eNPS RÁPIDO) */}
            {isWidgetEnabled('mood_tracker') && (
              <Card
                className="lg:col-span-1 border-line shadow-xs"
                header={
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs uppercase tracking-wider text-ink-muted">Termômetro de Clima</span>
                    <span className="text-[10px] font-mono bg-app-raised border border-line px-1.5 py-0.5 rounded text-ink-faint">Anônimo</span>
                  </div>
                }
              >
                <p className="text-xs text-ink-muted mb-4 font-normal">
                  Como está seu ritmo de trabalho hoje?
                </p>

                <div className="grid grid-cols-5 gap-1.5">
                  {MOOD_OPTIONS.map((mood) => {
                    const Icon = mood.icon;
                    const isSelected = selectedMood === mood.id;
                    return (
                      <m.button
                        key={mood.id}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleMoodSelect(mood.id)}
                        className={`p-2 rounded border flex flex-col items-center justify-center gap-1 transition-colors ${
                          isSelected
                            ? mood.activeColor
                            : `border-line bg-app-surface text-ink-muted ${mood.bgColor}`
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-[9.5px] font-semibold">{mood.label}</span>
                      </m.button>
                    );
                  })}
                </div>

                {moodSubmitted && (
                  <m.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 p-2.5 bg-ok-soft border border-ok/20 rounded text-xs text-ok flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 text-ok flex-shrink-0" />
                    <span>Feedback anônimo computado com sucesso.</span>
                  </m.div>
                )}
              </Card>
            )}

            {/* CENTRAL DE APROVAÇÕES PENDENTES */}
            {isWidgetEnabled('pending_approvals') && (
              <Card
                className="lg:col-span-2 border-line shadow-xs"
                header={
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs uppercase tracking-wider text-ink-muted">Aprovações Rápidas da Equipe</span>
                      <Badge variant="warning" size="sm">
                        {PENDING_REQUESTS.filter((r) => !approvedPendingIds.includes(r.id)).length} Pendentes
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate('/aprovacoes')}
                      rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    >
                      Abrir Central Completa
                    </Button>
                  </div>
                }
              >
                <div className="space-y-2.5">
                  {PENDING_REQUESTS.map((req) => {
                    const isApproved = approvedPendingIds.includes(req.id);
                    return (
                      <div
                        key={req.id}
                        className={`p-3 rounded border transition-all flex items-center justify-between gap-3 ${
                          isApproved
                            ? 'bg-ok-soft/30 border-ok/30 opacity-70'
                            : 'bg-app-surface border-line hover:border-line-strong shadow-xs'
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
                                • {req.role}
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
                                onClick={() => navigate('/aprovacoes')}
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
        </MotionItem>

        {/* 4. MOTOR DE REGRAS PREVENTIVAS & DESTAQUES DA EQUIPE */}
        <MotionItem>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* ALERTAS PREVENTIVOS */}
            {isWidgetEnabled('ai_insights') && (
              <div className="lg:col-span-2">
                <AIPredictiveInsightsCard />
              </div>
            )}

            {/* DESTAQUES DA EQUIPE */}
            {isWidgetEnabled('birthdays_announcements') && (
              <Card
                className="lg:col-span-1 border-line shadow-xs"
                header={
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs uppercase tracking-wider text-ink-muted">Destaques da Semana</span>
                    <Calendar className="w-4 h-4 text-ink-muted" />
                  </div>
                }
              >
                <div className="space-y-2.5">
                  {TEAM_EVENTS.map((evt, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 p-2.5 rounded bg-app-surface border border-line shadow-xs">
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
        </MotionItem>

        {/* 5. DISTRIBUIÇÃO DE HORAS EXTRAS POR DEPARTAMENTO */}
        <MotionItem>
          <Card
            className="border-line shadow-xs"
            header={
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider text-ink-muted">Distribuição de Horas Extras & Absenteísmo</span>
                <span className="text-[11px] font-mono text-ink-muted">Mês Vigente</span>
              </div>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {OVERTIME_DATA.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded bg-app-surface border border-line shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink">{item.dept}</span>
                    <span className="text-xs font-mono font-bold text-accent tabular-nums">+{item.hours}h</span>
                  </div>
                  <div className="w-full bg-app-sunk h-1.5 rounded-full overflow-hidden">
                    <m.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.percentOvertime}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className={`h-full rounded-full ${
                        item.percentOvertime > 80 ? 'bg-warn' : 'bg-accent'
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-ink-muted">
                    <span>Faltas / Atestados:</span>
                    <span className="font-mono font-semibold tabular-nums">{item.absences} ocorrências</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </MotionItem>

      </div>
    </MotionContainer>
  );
};

export default ExecutiveHomeDashboard;
