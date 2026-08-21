import React, { useState, useMemo } from 'react';
import { MessageSquare, Lock, BarChart3, CheckCircle, ShieldCheck, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useClimateSurveys } from '../hooks/useClimateSurveys';
import { Badge } from './ui/Badge';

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
  EXCELLENT: { label: 'Excelente / Motivado', emoji: '🤩', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
  GOOD: { label: 'Bom / Satisfeito', emoji: '😊', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
  NEUTRAL: { label: 'Neutro / Normal', emoji: '😐', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  BAD: { label: 'Desmotivado', emoji: '🙁', color: 'text-orange-400 border-orange-500/30 bg-orange-500/10' },
  STRESSED: { label: 'Estressado / Sob Pressão', emoji: '😫', color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' },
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
    if (surveys.length === 0) return { score: 0, promoters: 0, passives: 0, detractors: 0, zone: 'Sem Dados' };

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
    let zoneColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';

    if (eNpsScore >= 75) {
      zone = 'Zona de Excelência';
      zoneColor = 'text-emerald-300 bg-emerald-500/15 border-emerald-500/40 ring-1 ring-emerald-500/30';
    } else if (eNpsScore >= 50) {
      zone = 'Zona de Qualidade';
      zoneColor = 'text-blue-400 bg-blue-500/10 border-blue-500/30';
    } else if (eNpsScore < 0) {
      zone = 'Zona Crítica';
      zoneColor = 'text-rose-400 bg-rose-500/10 border-rose-500/30';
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
    <div className="space-y-6 font-sans text-slate-800 selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO MÓDULO */}
        <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-app-raised text-ink-muted rounded-lg border border-line">
                <MessageSquare className="w-5 h-5 text-current" />
              </span>
              Clima Organizacional & Pesquisa eNPS
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Termômetro de humor semanal e medição anônima de satisfação da equipe.
            </p>
          </div>

          {/* Abas Alternadoras */}
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('SURVEY')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'SURVEY' ? 'bg-accent text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Responder Pesquisa Anônima
            </button>

            <button
              onClick={() => setActiveTab('DASHBOARD_RH')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'DASHBOARD_RH' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Dashboard do RH (eNPS)
            </button>
          </div>
        </header>

        {/* TELA DE RESPOSTA DA PESQUISA ANÔNIMA */}
        {activeTab === 'SURVEY' && (
          <div className="max-w-3xl mx-auto">
            {hasSubmitted ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full mx-auto flex items-center justify-center text-2xl">
                  <CheckCircle className="w-8 h-8 text-emerald-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Obrigado pela sua resposta!</h2>
                <p className="text-xs text-slate-600">
                  Sua opinião foi gravada com <strong className="text-emerald-600">100% de anonimato</strong> no sistema.
                </p>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-500 font-mono">
                  Garantia de Privacidade: Nenhuma informação pessoal ou ID de usuário foi salvo junto com seu voto.
                </div>
                <button
                  onClick={() => setHasSubmitted(false)}
                  className="px-5 py-2 bg-accent hover:bg-accent-hover text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Enviar Nova Opinião
                </button>
              </div>
            ) : alreadyVotedInCycle ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 bg-blue-50 text-blue-600 border border-blue-200 rounded-full mx-auto flex items-center justify-center text-2xl">
                  <ShieldCheck className="w-8 h-8 text-blue-600" />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Participação Registrada no Ciclo Vigente (Q3/2026)</h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Você já participou anonimamente deste ciclo. Nosso sistema de <strong>Blind Ephemeral Token</strong> garante que cada colaborador vote apenas uma vez, sem expor sua identidade.
                </p>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-500 font-mono inline-block">
                  Status: Blind Token Consumido • Anonimato 100% Preservado
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitSurvey} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
                
                {/* BANNER DE ANONIMATO E PRIVACIDADE */}
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between gap-3 text-blue-900 text-xs">
                  <div className="flex items-center gap-3">
                    <Lock className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <div>
                      <strong className="block text-blue-900 font-bold">Pesquisa 100% Anônima (Blind Token)</strong>
                      Seu voto é registrado sem identificação de usuário. Cada colaborador pode votar apenas 1 vez por ciclo.
                    </div>
                  </div>
                  <Badge variant="success" className="text-[10px] whitespace-nowrap">Ciclo Q3/2026 Ativo</Badge>
                </div>

                {errorMessage && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800 font-medium">
                    {errorMessage}
                  </div>
                )}

                {/* TERMÔMETRO DE HUMOR */}
                <div className="space-y-3 text-center">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Como você está se sentindo no trabalho hoje? *
                  </label>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {(Object.keys(MOOD_CONFIG) as MoodType[]).map((key) => {
                      const mood = MOOD_CONFIG[key];
                      const isSelected = selectedMood === key;

                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSelectedMood(key)}
                          className={`p-3.5 rounded border text-center transition-all flex flex-col items-center gap-1.5 ${
                            isSelected
                              ? 'bg-blue-50 border-accent ring-1 ring-accent text-blue-900 shadow-sm'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          <span className="text-2xl">{mood.emoji}</span>
                          <span className="text-[11px] font-bold">{mood.label.split('/')[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ESCALA eNPS (0 A 10) */}
                <div className="space-y-3 text-center pt-4 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    De 0 a 10, o quanto você recomendaria nossa empresa como um bom lugar para trabalhar? *
                  </label>

                  <div className="grid grid-cols-11 gap-1.5 sm:gap-2">
                    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
                      const isSelected = selectedEnps === score;

                      return (
                        <button
                          key={score}
                          type="button"
                          onClick={() => setSelectedEnps(score)}
                          className={`py-2.5 rounded border text-xs font-mono font-bold transition-all ${
                            isSelected
                              ? score >= 9
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                                : score >= 7
                                ? 'bg-amber-500 text-white border-amber-500 shadow-sm'
                                : 'bg-red-600 text-white border-red-600 shadow-sm'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {score}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-between text-[10px] text-slate-500 font-mono pt-1">
                    <span className="text-red-600 font-semibold">0-6: Detrator</span>
                    <span className="text-amber-600 font-semibold">7-8: Neutro</span>
                    <span className="text-emerald-600 font-semibold">9-10: Promotor</span>
                  </div>
                </div>

                {/* SELEÇÃO DE DEPARTAMENTO */}
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-600">
                    Seu Departamento / Setor (Opcional)
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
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
                <div className="space-y-2 pt-4 border-t border-slate-100">
                  <label className="block text-xs font-bold text-slate-600">
                    Sugestão ou Comentário Anônimo (Opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Escreva sugestões de melhoria para o ambiente de trabalho..."
                    className="w-full bg-white border border-slate-300 rounded p-3 text-xs text-slate-800 focus:outline-none focus:border-accent resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-accent hover:bg-accent-hover rounded font-bold text-xs text-white shadow-sm transition-all"
                >
                  {isSubmitting ? 'Enviando Voto Anônimo...' : 'Enviar Resposta Anônima'}
                </button>

              </form>
            )}
          </div>
        )}

        {/* DASHBOARD DO RH: CÁLCULO DO eNPS */}
        {activeTab === 'DASHBOARD_RH' && (
          <div className="space-y-6">
            
            {/* MÉTRICAS PRINCIPAIS DO eNPS */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              
              {/* Card de Score eNPS */}
              <div className="bg-white border border-slate-200 p-5 rounded shadow-sm flex flex-col justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Pontuação eNPS da Empresa
                </span>
                <div className="my-2">
                  <span className="text-4xl font-extrabold font-mono text-slate-800">
                    {npsMetrics.score > 0 ? `+${npsMetrics.score}` : npsMetrics.score}
                  </span>
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200 inline-block self-start">
                  {npsMetrics.zone}
                </span>
              </div>

              {/* Promotores */}
              <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
                <span className="text-xs font-bold uppercase text-emerald-600 block mb-1">
                  Promotores (Notas 9-10)
                </span>
                <div className="text-3xl font-extrabold font-mono text-slate-800">{npsMetrics.pctPromoters}%</div>
                <p className="text-xs text-slate-500 mt-1">{npsMetrics.promoters} colaboradores satisfeitos</p>
              </div>

              {/* Neutros */}
              <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
                <span className="text-xs font-bold uppercase text-amber-600 block mb-1">
                  Neutros (Notas 7-8)
                </span>
                <div className="text-3xl font-extrabold font-mono text-slate-800">{npsMetrics.pctPassives}%</div>
                <p className="text-xs text-slate-500 mt-1">{npsMetrics.passives} colaboradores neutros</p>
              </div>

              {/* Detratores */}
              <div className="bg-white border border-slate-200 p-5 rounded shadow-sm">
                <span className="text-xs font-bold uppercase text-red-600 block mb-1">
                  Detratores (Notas 0-6)
                </span>
                <div className="text-3xl font-extrabold font-mono text-slate-800">{npsMetrics.pctDetractors}%</div>
                <p className="text-xs text-slate-500 mt-1">{npsMetrics.detractors} insatisfeitos</p>
              </div>

            </div>

            {/* MURO DE FEEDBACKS ANÔNIMOS */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-indigo-600" />
                  <span>Muro de Comentários Anônimos ({surveys.filter(s => s.feedback_text).length})</span>
                </h2>
                <span className="text-xs text-slate-500 font-mono">Atualizado em tempo real</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {surveys.filter(s => s.feedback_text).map((survey) => {
                  const mood = MOOD_CONFIG[survey.mood_type];

                  return (
                    <div key={survey.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 flex items-center gap-1">
                          <span>{mood.label.split('/')[0]}</span>
                        </span>
                        <span className="text-xs font-mono font-bold text-accent">
                          eNPS: {survey.enps_score}/10
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 italic leading-relaxed">
                        "{survey.feedback_text}"
                      </p>

                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono border-t border-slate-200">
                        <span>Setor: {survey.department}</span>
                        <span>{new Date(survey.created_at).toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};

export default ClimateNpsScreen;
