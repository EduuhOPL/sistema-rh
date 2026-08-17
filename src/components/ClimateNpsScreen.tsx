import React, { useState, useMemo } from 'react';
import { MessageSquare, Lock, BarChart3, CheckCircle } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

// ==============================================================================
// TIPOS E INTERFACES DO CLIMA ORGANIZACIONAL & eNPS
// ==============================================================================

export type MoodType = 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'BAD' | 'STRESSED';

export interface ClimateSurveyResponse {
  id: string;
  enpsScore: number;       // 0 a 10
  moodType: MoodType;
  department: string;
  feedbackText?: string;
  createdAt: string;       // ISO String
}

const MOOD_CONFIG: Record<MoodType, { label: string; emoji: string; color: string }> = {
  EXCELLENT: { label: 'Excelente / Motivado', emoji: '', color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
  GOOD: { label: 'Bom / Satisfeito', emoji: '', color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
  NEUTRAL: { label: 'Neutro / Normal', emoji: '', color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
  BAD: { label: 'Desmotivado', emoji: '', color: 'text-orange-400 border-orange-500/30 bg-orange-500/10' },
  STRESSED: { label: 'Estressado / Sob Pressão', emoji: '', color: 'text-rose-400 border-rose-500/30 bg-rose-500/10' },
};

// Mock Inicial de Respostas Anônimas para Demonstração do Dashboard RH
const MOCK_SURVEYS: ClimateSurveyResponse[] = [
  { id: 'srv-1', enpsScore: 10, moodType: 'EXCELLENT', department: 'Tecnologia da Informação', feedbackText: 'Ambiente sensacional! A cultura de autonomia e horários flexíveis torna o trabalho muito motivador.', createdAt: '2026-08-11T10:00:00Z' },
  { id: 'srv-2', enpsScore: 9, moodType: 'GOOD', department: 'Recursos Humanos', feedbackText: 'Processos bem estruturados e ótima integração com a liderança.', createdAt: '2026-08-11T11:30:00Z' },
  { id: 'srv-3', enpsScore: 8, moodType: 'NEUTRAL', department: 'Financeiro', feedbackText: 'Trabalho tranquilo, mas poderíamos ter mais momentos de integração entre as equipes.', createdAt: '2026-08-10T14:20:00Z' },
  { id: 'srv-4', enpsScore: 10, moodType: 'EXCELLENT', department: 'Produto & Design', feedbackText: 'Excelente suporte para treinamentos e cursos de capacitação.', createdAt: '2026-08-10T16:00:00Z' },
  { id: 'srv-5', enpsScore: 5, moodType: 'STRESSED', department: 'Operações', feedbackText: 'Semanas de fechamento de projeto com volume muito alto de demandas.', createdAt: '2026-08-09T09:15:00Z' },
];

export const ClimateNpsScreen: React.FC = () => {
  // ----------------------------------------------------------------------------
  // ESTADOS DA TELA
  // ----------------------------------------------------------------------------
  const [surveys, setSurveys] = useState<ClimateSurveyResponse[]>(MOCK_SURVEYS);
  const [activeTab, setActiveTab] = useState<'SURVEY' | 'DASHBOARD_RH'>('SURVEY');

  // Formulário Anônimo
  const [selectedMood, setSelectedMood] = useState<MoodType>('EXCELLENT');
  const [selectedEnps, setSelectedEnps] = useState<number>(10);
  const [department, setDepartment] = useState<string>('Tecnologia da Informação');
  const [feedbackText, setFeedbackText] = useState<string>('');
  
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [hasSubmitted, setHasSubmitted] = useState<boolean>(false);

  // ----------------------------------------------------------------------------
  // SUBMISSÃO 100% ANÔNIMA PARA A TABELA 'climate_surveys'
  // ----------------------------------------------------------------------------
  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload = {
        enps_score: selectedEnps,
        mood_type: selectedMood,
        department,
        feedback_text: feedbackText,
      };

      if (isSupabaseConfigured) {
        // Inserção na tabela anônima (sem user_id!)
        const { error } = await supabase.from('climate_surveys').insert([payload]);
        if (error) console.error('Erro ao enviar pesquisa:', error);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      // Adiciona localmente para atualizar o Dashboard do RH em tempo real
      const newResponse: ClimateSurveyResponse = {
        id: `srv-${Date.now()}`,
        enpsScore: selectedEnps,
        moodType: selectedMood,
        department,
        feedbackText,
        createdAt: new Date().toISOString(),
      };

      setSurveys((prev) => [newResponse, ...prev]);
      setHasSubmitted(true);
    } catch (err) {
      console.error('Falha no envio:', err);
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
      if (s.enpsScore >= 9) promoters++;
      else if (s.enpsScore >= 7) passives++;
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
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#2563EB] selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO MÓDULO */}
        <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <MessageSquare className="w-5 h-5 text-[#2563EB]" />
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
                activeTab === 'SURVEY' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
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
                  className="px-5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  Enviar Nova Opinião
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitSurvey} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
                
                {/* BANNER DE ANONIMATO E PRIVACIDADE */}
                <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-center gap-3 text-blue-900 text-xs">
                  <Lock className="w-5 h-5 text-blue-600 flex-shrink-0" />
                  <div>
                    <strong className="block text-blue-900 font-bold">Pesquisa 100% Anônima</strong>
                    Seu voto e feedback são totalmente desvinculados do seu perfil de usuário. Fique à vontade para expressar sua opinião sincera.
                  </div>
                </div>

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
                              ? 'bg-blue-50 border-[#20a8d8] ring-1 ring-[#20a8d8] text-blue-900 shadow-sm'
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
                    className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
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
                    className="w-full bg-white border border-slate-300 rounded p-3 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-[#20a8d8] hover:bg-[#1b93be] rounded font-bold text-xs text-white shadow-sm transition-all"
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
                  <span>Muro de Comentários Anônimos ({surveys.filter(s => s.feedbackText).length})</span>
                </h2>
                <span className="text-xs text-slate-500 font-mono">Atualizado em tempo real</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {surveys.filter(s => s.feedbackText).map((survey) => {
                  const mood = MOOD_CONFIG[survey.moodType];

                  return (
                    <div key={survey.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 flex items-center gap-1">
                          <span>{mood.label.split('/')[0]}</span>
                        </span>
                        <span className="text-xs font-mono font-bold text-[#20a8d8]">
                          eNPS: {survey.enpsScore}/10
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 italic leading-relaxed">
                        "{survey.feedbackText}"
                      </p>

                      <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono border-t border-slate-200">
                        <span>Setor: {survey.department}</span>
                        <span>{new Date(survey.createdAt).toLocaleDateString('pt-BR')}</span>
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
