import React, { useState, useMemo } from 'react';
import { m } from 'motion/react';
import { MessageSquare, Lock, CheckCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useClimateSurveys } from '../hooks/useClimateSurveys';
import { Badge } from './ui/Badge';
import { MotionContainer, MotionItem, MotionCard } from './ui/motion/MotionWrapper';

export type MoodType = 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'BAD' | 'STRESSED';

export interface ClimateSurveyResponse {
  id: string;
  enpsScore: number;
  moodType: MoodType;
  department: string;
  feedbackText?: string;
  createdAt: string;
}

const MOOD_CONFIG: Record<MoodType, { label: string; emoji: string; color: string }> = {
  EXCELLENT: { label: 'Excelente / Motivado', emoji: '🤩', color: 'text-ok border-ok bg-ok-soft' },
  GOOD: { label: 'Bom / Satisfeito', emoji: '😊', color: 'text-accent border-accent bg-accent-soft' },
  NEUTRAL: { label: 'Neutro / Normal', emoji: '😐', color: 'text-warn border-warn bg-warn-soft' },
  BAD: { label: 'Desmotivado', emoji: '🙁', color: 'text-warn border-warn bg-warn-soft' },
  STRESSED: { label: 'Estressado / Sob Pressão', emoji: '😫', color: 'text-crit border-crit bg-crit-soft' },
};

export const ClimateNpsScreen: React.FC = () => {
  const { profile } = useAuth();
  const { surveys, currentCycleId, hasUserAlreadyVoted, submitSurvey } = useClimateSurveys();

  const [activeTab, setActiveTab] = useState<'SURVEY' | 'DASHBOARD_RH'>('SURVEY');

  // Formulário Anônimo
  const [selectedMood, setSelectedMood] = useState<MoodType>('EXCELLENT');
  const [selectedEnps, setSelectedEnps] = useState<number>(10);
  const [department, setDepartment] = useState<string>(profile?.departamento || 'Tecnologia da Informação');
  const [feedbackText, setFeedbackText] = useState<string>('');
  
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const userId = profile?.id || 'guest_user';
  const alreadyVotedInCycle = hasUserAlreadyVoted(userId, currentCycleId);

  // Submissão 100% Anônima com Blind Cycle Token Anti-Duplicidade
  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await submitSurvey(
        userId,
        selectedEnps,
        selectedMood,
        department,
        feedbackText,
        currentCycleId
      );

      if (result.success) {
        setHasSubmitted(true);
      } else {
        setErrorMessage(result.error || 'Erro ao processar resposta.');
      }
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------------------------------
  // CÁLCULO DA PONTUAÇÃO eNPS (% PROMOTORES - % DETRATORES)
  // ----------------------------------------------------------------------------
  const npsMetrics = useMemo(() => {
    if (surveys.length === 0) return { score: 0, promoters: 0, passives: 0, detractors: 0, zone: 'Sem Dados', zoneColor: 'text-ink-muted bg-app-raised border-line' };

    let promoters = 0; // Notas 9 e 10
    let passives = 0;   // Notas 7 e 8
    let detractors = 0; // Notas 0 a 6

    surveys.forEach((s) => {
      if (s.enps_score >= 9) promoters++;
      else if (s.enps_score >= 7) passives++;
      else detractors++;
    });

    const total = surveys.length;
    const pctPromoters = (promoters / total) * 100;
    const pctDetractors = (detractors / total) * 100;
    const eNpsScore = Math.round(pctPromoters - pctDetractors);

    // Zonas Oficiais de Classificação de eNPS
    let zone = 'Zona de Aperfeiçoamento';
    let zoneColor = 'text-warn bg-warn-soft border-warn/30';

    if (eNpsScore >= 75) {
      zone = 'Zona de Excelência';
      zoneColor = 'text-ok bg-ok-soft border-ok/40 ring-1 ring-ok/30';
    } else if (eNpsScore >= 50) {
      zone = 'Zona de Qualidade';
      zoneColor = 'text-accent bg-accent-soft border-accent/30';
    } else if (eNpsScore < 0) {
      zone = 'Zona Crítica';
      zoneColor = 'text-crit bg-crit-soft border-crit/30';
    }

    return {
      score: eNpsScore,
      promoters,
      passives,
      detractors,
      pctPromoters: Math.round(pctPromoters),
      pctPassives: Math.round((passives / total) * 100),
      pctDetractors: Math.round(pctDetractors),
      zone,
      zoneColor,
      total,
    };
  }, [surveys]);

  return (
    <MotionContainer className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO MÓDULO */}
        <MotionItem>
          <header className="bg-app-surface border border-line rounded-lg p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-xl font-bold text-ink tracking-tight flex items-center gap-2.5">
                <span className="p-2 bg-app-raised text-ink-muted rounded-md border border-line">
                  <MessageSquare className="w-5 h-5 text-current" />
                </span>
                Clima Organizacional & Pesquisa eNPS
              </h1>
              <p className="text-xs text-ink-muted mt-1 font-normal">
                Termômetro de humor semanal e medição anônima de satisfação da equipe.
              </p>
            </div>

            {/* Abas Alternadoras com Mola */}
            <div className="flex items-center gap-1.5 bg-app-raised p-1 rounded-lg border border-line">
              <button
                onClick={() => setActiveTab('SURVEY')}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeTab === 'SURVEY' ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {activeTab === 'SURVEY' && (
                  <m.div
                    layoutId="climate-tab-indicator"
                    className="absolute inset-0 bg-accent rounded-md shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">Responder Pesquisa Anônima</span>
              </button>

              <button
                onClick={() => setActiveTab('DASHBOARD_RH')}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeTab === 'DASHBOARD_RH' ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {activeTab === 'DASHBOARD_RH' && (
                  <m.div
                    layoutId="climate-tab-indicator"
                    className="absolute inset-0 bg-ok rounded-md shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">Dashboard do RH (eNPS)</span>
              </button>
            </div>
          </header>
        </MotionItem>

        {/* TELA DE RESPOSTA DA PESQUISA ANÔNIMA */}
        {activeTab === 'SURVEY' && (
          <MotionItem>
            <div className="max-w-3xl mx-auto">
              {hasSubmitted ? (
                <div className="bg-app-surface border border-line rounded-lg p-8 text-center space-y-4 shadow-xs">
                  <div className="w-14 h-14 bg-ok-soft text-ok border border-ok/20 rounded-full mx-auto flex items-center justify-center text-2xl">
                    <CheckCircle className="w-8 h-8 text-ok" />
                  </div>
                  <h2 className="text-xl font-bold text-ink">Obrigado pela sua resposta!</h2>
                  <p className="text-xs text-ink-muted">
                    Sua opinião foi gravada com <strong className="text-ok font-semibold">100% de anonimato</strong> no sistema.
                  </p>
                  <div className="bg-app-raised p-3 rounded-lg border border-line text-xs text-ink-muted font-mono">
                    Garantia de Privacidade: Nenhuma informação pessoal ou ID de usuário foi salvo junto com seu voto.
                  </div>
                  <button
                    onClick={() => setHasSubmitted(false)}
                    className="px-5 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-bold rounded-lg transition-colors shadow-xs"
                  >
                    Enviar Nova Opinião
                  </button>
                </div>
              ) : alreadyVotedInCycle ? (
                <div className="bg-app-surface border border-line rounded-lg p-8 text-center space-y-4 shadow-xs">
                  <div className="w-14 h-14 bg-accent-soft text-accent border border-accent/20 rounded-full mx-auto flex items-center justify-center text-2xl">
                    <ShieldCheck className="w-8 h-8 text-accent" />
                  </div>
                  <h2 className="text-xl font-bold text-ink">Participação Registrada no Ciclo Vigente (Q3/2026)</h2>
                  <p className="text-xs text-ink-muted max-w-md mx-auto">
                    Você já participou anonimamente deste ciclo. Nosso sistema de <strong>Blind Ephemeral Token</strong> garante que cada colaborador vote apenas uma vez, sem expor sua identidade.
                  </p>
                  <div className="bg-app-raised p-3 rounded-lg border border-line text-xs text-ink-muted font-mono inline-block">
                    Status: Blind Token Consumido • Anonimato 100% Preservado
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitSurvey} className="bg-app-surface border border-line rounded-lg p-6 sm:p-8 shadow-xs space-y-6">
                  
                  {/* BANNER DE ANONIMATO E PRIVACIDADE */}
                  <div className="p-3.5 bg-accent-soft border border-accent/20 rounded-lg flex items-center justify-between gap-3 text-ink text-xs">
                    <div className="flex items-center gap-3">
                      <Lock className="w-5 h-5 text-accent flex-shrink-0" />
                      <div>
                        <strong className="block text-ink font-bold">Pesquisa 100% Anônima (Blind Token)</strong>
                        Seu voto é registrado sem identificação de usuário. Cada colaborador pode votar apenas 1 vez por ciclo.
                      </div>
                    </div>
                    <Badge variant="success" className="text-[10px] whitespace-nowrap">Ciclo Q3/2026 Ativo</Badge>
                  </div>

                  {errorMessage && (
                    <div className="p-3 bg-crit-soft border border-crit/20 rounded text-xs text-crit-text font-medium">
                      {errorMessage}
                    </div>
                  )}

                  {/* TERMÔMETRO DE HUMOR */}
                  <div className="space-y-3 text-center">
                    <label className="block text-xs font-bold text-ink-muted uppercase tracking-wider">
                      Como você está se sentindo no trabalho hoje? *
                    </label>
                    
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      {(Object.keys(MOOD_CONFIG) as MoodType[]).map((key) => {
                        const mood = MOOD_CONFIG[key];
                        const isSelected = selectedMood === key;

                        return (
                          <m.button
                            key={key}
                            type="button"
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.96 }}
                            onClick={() => setSelectedMood(key)}
                            className={`p-3.5 rounded-lg border text-center transition-colors flex flex-col items-center gap-1.5 ${
                              isSelected
                                ? 'bg-accent-soft border-accent ring-1 ring-accent text-ink shadow-xs'
                                : 'bg-app-surface border-line text-ink-muted hover:border-line-strong'
                            }`}
                          >
                            <span className="text-2xl">{mood.emoji}</span>
                            <span className="text-[11px] font-bold">{mood.label.split('/')[0]}</span>
                          </m.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* ESCALA eNPS (0 A 10) */}
                  <div className="space-y-3 text-center pt-4 border-t border-line">
                    <label className="block text-xs font-bold text-ink-muted uppercase tracking-wider">
                      De 0 a 10, o quanto você recomendaria nossa empresa como um bom lugar para trabalhar? *
                    </label>

                    <div className="grid grid-cols-11 gap-1.5 sm:gap-2">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
                        const isSelected = selectedEnps === score;

                        return (
                          <m.button
                            key={score}
                            type="button"
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.94 }}
                            onClick={() => setSelectedEnps(score)}
                            className={`py-2.5 rounded-md border text-xs font-mono font-bold transition-colors ${
                              isSelected
                                ? score >= 9
                                  ? 'bg-ok text-white border-ok shadow-xs'
                                  : score >= 7
                                  ? 'bg-warn text-white border-warn shadow-xs'
                                  : 'bg-crit text-white border-crit shadow-xs'
                                : 'bg-app-surface border-line text-ink hover:bg-app-raised'
                            }`}
                          >
                            {score}
                          </m.button>
                        );
                      })}
                    </div>

                    <div className="flex justify-between text-[10px] text-ink-muted font-mono pt-1">
                      <span className="text-crit font-semibold">0-6: Detrator</span>
                      <span className="text-warn font-semibold">7-8: Neutro</span>
                      <span className="text-ok font-semibold">9-10: Promotor</span>
                    </div>
                  </div>

                  {/* SELEÇÃO DE DEPARTAMENTO */}
                  <div className="space-y-2 pt-4 border-t border-line">
                    <label className="block text-xs font-bold text-ink-muted">
                      Seu Departamento / Setor (Opcional)
                    </label>
                    <select
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                    >
                      <option value="Tecnologia da Informação">Tecnologia da Informação</option>
                      <option value="Recursos Humanos">Recursos Humanos</option>
                      <option value="Financeiro">Financeiro</option>
                      <option value="Produto & Design">Produto & Design</option>
                      <option value="Operações & Logística">Operações & Logística</option>
                      <option value="Geral">Geral</option>
                    </select>
                  </div>

                  {/* SUGESTÃO / FEEDBACK LIVRE */}
                  <div className="space-y-2 pt-4 border-t border-line">
                    <label className="block text-xs font-bold text-ink-muted">
                      Sugestão ou Comentário Anônimo (Opcional)
                    </label>
                    <textarea
                      rows={3}
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Escreva sugestões de melhoria para o ambiente de trabalho..."
                      className="w-full bg-app-surface border border-line rounded p-3 text-xs text-ink focus:outline-none focus:border-accent resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-accent hover:bg-accent-hover rounded-md font-bold text-xs text-white shadow-xs transition-colors"
                  >
                    {isSubmitting ? 'Enviando Voto Anônimo...' : 'Enviar Resposta Anônima'}
                  </button>

                </form>
              )}
            </div>
          </MotionItem>
        )}

        {/* DASHBOARD DO RH: CÁLCULO DO eNPS */}
        {activeTab === 'DASHBOARD_RH' && (
          <MotionItem>
            <div className="space-y-6">
              
              {/* MÉTRICAS PRINCIPAIS DO eNPS */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                
                {/* Card de Score eNPS */}
                <MotionCard isInteractive className="p-5 flex flex-col justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Pontuação eNPS da Empresa
                  </span>
                  <div className="my-2">
                    <span className="text-4xl font-extrabold font-mono text-ink tabular-nums">
                      {npsMetrics.score > 0 ? `+${npsMetrics.score}` : npsMetrics.score}
                    </span>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded border inline-block self-start ${npsMetrics.zoneColor}`}>
                    {npsMetrics.zone}
                  </span>
                </MotionCard>

                {/* Promotores */}
                <MotionCard isInteractive className="p-5 flex flex-col justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Promotores (Notas 9-10)
                  </span>
                  <div className="my-2">
                    <span className="text-4xl font-extrabold font-mono text-ok tabular-nums">
                      {npsMetrics.pctPromoters}%
                    </span>
                  </div>
                  <span className="text-xs text-ink-muted font-mono">
                    {npsMetrics.promoters} colaboradores
                  </span>
                </MotionCard>

                {/* Neutros */}
                <MotionCard isInteractive className="p-5 flex flex-col justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Neutros (Notas 7-8)
                  </span>
                  <div className="my-2">
                    <span className="text-4xl font-extrabold font-mono text-warn tabular-nums">
                      {npsMetrics.pctPassives}%
                    </span>
                  </div>
                  <span className="text-xs text-ink-muted font-mono">
                    {npsMetrics.passives} colaboradores
                  </span>
                </MotionCard>

                {/* Detratores */}
                <MotionCard isInteractive className="p-5 flex flex-col justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                    Detratores (Notas 0-6)
                  </span>
                  <div className="my-2">
                    <span className="text-4xl font-extrabold font-mono text-crit tabular-nums">
                      {npsMetrics.pctDetractors}%
                    </span>
                  </div>
                  <span className="text-xs text-ink-muted font-mono">
                    {npsMetrics.detractors} colaboradores
                  </span>
                </MotionCard>

              </div>
            </div>
          </MotionItem>
        )}

      </div>
    </MotionContainer>
  );
};

export default ClimateNpsScreen;
