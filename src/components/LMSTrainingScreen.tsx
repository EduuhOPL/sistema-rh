import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, Award, Printer, Video, FileText, PenTool, Download } from 'lucide-react';

// ==============================================================================
// TIPOS E INTERFACES DO LMS INTERNO
// ==============================================================================

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
}

export interface XAPIStatement {
  timestamp: string;
  actor: string;
  verb: 'experienced' | 'attempted' | 'answered' | 'passed' | 'failed' | 'completed';
  objectName: string;
  result?: { score?: number; success?: boolean; completion?: boolean };
}

export interface TrainingModule {
  id: string;
  title: string;
  videoUrl?: string;
  pdfUrl?: string;
  scormPackageUrl?: string; // Suporte a pacotes SCORM 1.2 / 2004
  quiz?: QuizQuestion[];
}

export interface TrainingTrack {
  id: string;
  title: string;
  description: string;
  category: string;
  workloadHours: number;
  isScormCompatible?: boolean;
  targetCompetencies?: string[]; // Ex: ["Segurança da Informação", "LGPD", "Liderança"]
  modules: TrainingModule[];
}

export interface UserTrainingProgress {
  trainingId: string;
  progressPercent: number;
  score?: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  completedAt?: string;
  certificateCode?: string;
}

// Mock inicial de Cursos e Trilhas de Aprendizagem
const INITIAL_TRAININGS: TrainingTrack[] = [
  {
    id: 'tr-101',
    title: 'Integração & Onboarding Institucional 2026',
    description: 'Trilha obrigatória para novos colaboradores: cultura, políticas internas, segurança do trabalho e LGPD.',
    category: 'Onboarding',
    workloadHours: 6,
    modules: [
      {
        id: 'mod-1',
        title: 'Módulo 1: Cultura, Visão e Valores da Empresa',
        videoUrl: 'https://www.youtube.com/embed/L_LUpnjgPso',
        pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        quiz: [
          {
            id: 'q1',
            question: 'Qual é a principal missão institucional da nossa empresa?',
            options: [
              'Entregar soluções inovadoras com segurança e excelência',
              'Apenas cumprir metas de vendas trimestrais',
              'Evitar novos projetos e manter processos antigos',
            ],
            correctOptionIndex: 0,
          },
        ],
      },
      {
        id: 'mod-2',
        title: 'Módulo 2: Segurança da Informação & Proteção de Dados (LGPD)',
        videoUrl: 'https://www.youtube.com/embed/inWWhr5tnEA',
        pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        quiz: [
          {
            id: 'q2',
            question: 'O que deve ser feito ao identificar um e-mail suspeito de phishing?',
            options: [
              'Abrir os anexos imediatamente',
              'Reportar imediatamente à equipe de Segurança da TI',
              'Encaminhar para todos os colegas de equipe',
            ],
            correctOptionIndex: 1,
          },
        ],
      },
    ],
  },
  {
    id: 'tr-102',
    title: 'Liderança Eficiente e Gestão de Pessoas',
    description: 'Capacitação avançada em comunicação empática, feedbacks construtivos e gestão de metas.',
    category: 'Liderança',
    workloadHours: 12,
    modules: [
      {
        id: 'mod-3',
        title: 'Módulo 1: Comunicação Não-Violenta e Feedbacks',
        videoUrl: 'https://www.youtube.com/embed/H14bBuluwB8',
      },
    ],
  },
];

export const LMSTrainingScreen: React.FC = () => {
  const { profile } = useAuth();
  const isRH = profile?.role === 'RH_ADMIN';

  // ----------------------------------------------------------------------------
  // ESTADOS DA TELA
  // ----------------------------------------------------------------------------
  const [trainings, setTrainings] = useState<TrainingTrack[]>(INITIAL_TRAININGS);
  const [activeTab, setActiveTab] = useState<'LEARNER' | 'COMPETENCIAS' | 'RH_ADMIN'>('LEARNER');

  // Cursos selecionado pelo Colaborador
  const [selectedTraining, setSelectedTraining] = useState<TrainingTrack | null>(INITIAL_TRAININGS[0]);
  const [activeModuleIndex, setActiveModuleIndex] = useState<number>(0);

  // Progresso do Usuário
  const [userProgress, setUserProgress] = useState<Record<string, UserTrainingProgress>>({
    'tr-101': {
      trainingId: 'tr-101',
      progressPercent: 50,
      status: 'IN_PROGRESS',
    },
  });

  // Estado do Quiz de Fixação
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizScore, setQuizScore] = useState<number | null>(null);

  // Estado de Visualização do Certificado Digital em PDF/Modal
  const [viewingCertificate, setViewingCertificate] = useState<{
    trainingTitle: string;
    studentName: string;
    workload: number;
    completedAt: string;
    code: string;
  } | null>(null);

  // Formulário de Cadastro pelo RH
  const [newTraining, setNewTraining] = useState({
    title: '',
    description: '',
    category: 'Onboarding',
    workloadHours: 4,
    videoUrl: 'https://www.youtube.com/embed/inWWhr5tnEA',
  });

  // ----------------------------------------------------------------------------
  // AVALIAÇÃO DO QUIZ E FINALIZAÇÃO DO MÓDULO
  // ----------------------------------------------------------------------------
  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTraining) return;

    const currentModule = selectedTraining.modules[activeModuleIndex];
    if (!currentModule?.quiz) return;

    let correctCount = 0;
    currentModule.quiz.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctOptionIndex) {
        correctCount++;
      }
    });

    const calculatedScore = Math.round((correctCount / currentModule.quiz.length) * 100);
    setQuizScore(calculatedScore);

    if (calculatedScore >= 70) {
      // Avança progresso para 100% se for o último módulo
      const isLastModule = activeModuleIndex === selectedTraining.modules.length - 1;
      const newPercent = isLastModule ? 100 : Math.round(((activeModuleIndex + 1) / selectedTraining.modules.length) * 100);

      const code = `CERT-${profile?.id.substring(0, 8)}-${Date.now().toString(36).toUpperCase()}`;

      setUserProgress((prev) => ({
        ...prev,
        [selectedTraining.id]: {
          trainingId: selectedTraining.id,
          progressPercent: newPercent,
          score: calculatedScore,
          status: newPercent === 100 ? 'COMPLETED' : 'IN_PROGRESS',
          completedAt: newPercent === 100 ? new Date().toISOString() : undefined,
          certificateCode: newPercent === 100 ? code : undefined,
        },
      }));
    }
  };

  // Cadastrar nova trilha pelo RH
  const handleCreateTraining = (e: React.FormEvent) => {
    e.preventDefault();
    const createdTrack: TrainingTrack = {
      id: `tr-${Date.now()}`,
      title: newTraining.title,
      description: newTraining.description,
      category: newTraining.category,
      workloadHours: newTraining.workloadHours,
      modules: [
        {
          id: `mod-${Date.now()}`,
          title: `Módulo Introdução - ${newTraining.title}`,
          videoUrl: newTraining.videoUrl,
        },
      ],
    };

    setTrainings((prev) => [...prev, createdTrack]);
    setNewTraining({ title: '', description: '', category: 'Onboarding', workloadHours: 4, videoUrl: '' });
    setActiveTab('LEARNER');
    setSelectedTraining(createdTrack);
  };

  const [xapiStatements, setXapiStatements] = useState<XAPIStatement[]>([
    {
      timestamp: '2026-08-21 09:00:15',
      actor: profile?.fullName || 'Eduardo Souza',
      verb: 'experienced',
      objectName: 'Pacote SCORM: Segurança da Informação & LGPD 2026',
    },
    {
      timestamp: '2026-08-21 09:05:40',
      actor: profile?.fullName || 'Eduardo Souza',
      verb: 'answered',
      objectName: 'Quiz Interativo SCORM - Questão 1 (Phishing)',
      result: { score: 100, success: true },
    },
    {
      timestamp: '2026-08-21 09:10:02',
      actor: profile?.fullName || 'Eduardo Souza',
      verb: 'passed',
      objectName: 'Módulo 2: Segurança & LGPD',
      result: { score: 100, completion: true },
    },
  ]);

  // Disparo de evento xAPI
  const emitXAPIStatement = (verb: 'experienced' | 'attempted' | 'answered' | 'passed' | 'completed', objName: string) => {
    const statement: XAPIStatement = {
      timestamp: new Date().toLocaleTimeString(),
      actor: profile?.fullName || 'Colaborador',
      verb,
      objectName: objName,
      result: { completion: true, success: true, score: 100 },
    };
    setXapiStatements((prev) => [statement, ...prev]);
  };

  // ----------------------------------------------------------------------------
  // RENDERIZAÇÃO DA TELA
  // ----------------------------------------------------------------------------
  return (
    <div className="space-y-6 font-sans text-slate-800 selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO LMS */}
        <header className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-app-raised text-ink-muted rounded-lg border border-line">
                <GraduationCap className="w-5 h-5 text-current" />
              </span>
              Módulo de Treinamentos & LMS (SCORM / xAPI)
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Plataforma corporativa com suporte a SCORM 1.2/2004, eventos xAPI (Tin Can) e mapeamento por competências.
            </p>
          </div>

          {/* Abas Alternadoras de Visão */}
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveTab('LEARNER')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'LEARNER' ? 'bg-accent text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Meus Treinamentos
            </button>

            <button
              onClick={() => setActiveTab('COMPETENCIAS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'COMPETENCIAS' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Relatório por Competências
            </button>

            {isRH && (
              <button
                onClick={() => setActiveTab('RH_ADMIN')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'RH_ADMIN' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                Gestão do RH
              </button>
            )}
          </div>
        </header>

        {/* VISÃO DO RH: CADASTRO DE TRILHAS */}
        {activeTab === 'RH_ADMIN' && isRH && (
          <form onSubmit={handleCreateTraining} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              Cadastrar Nova Trilha de Aprendizagem
            </h2>
            <p className="text-xs text-slate-500">Insira as informações do novo treinamento institucional.</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Título da Trilha *
                </label>
                <input
                  type="text"
                  required
                  value={newTraining.title}
                  onChange={(e) => setNewTraining({ ...newTraining, title: e.target.value })}
                  placeholder="Ex: Treinamento em NR-10 e Segurança..."
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Categoria
                </label>
                <select
                  value={newTraining.category}
                  onChange={(e) => setNewTraining({ ...newTraining, category: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-accent"
                >
                  <option value="Onboarding">Onboarding / Integração</option>
                  <option value="Segurança">Segurança do Trabalho & NRs</option>
                  <option value="Tecnologia">Tecnologia & Inovação</option>
                  <option value="Liderança">Liderança & Gestão</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Descrição Detalhada *
                </label>
                <textarea
                  rows={2}
                  required
                  value={newTraining.description}
                  onChange={(e) => setNewTraining({ ...newTraining, description: e.target.value })}
                  placeholder="Descreva o objetivo do treinamento..."
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Carga Horária (Horas)
                </label>
                <input
                  type="number"
                  value={newTraining.workloadHours}
                  onChange={(e) => setNewTraining({ ...newTraining, workloadHours: Number(e.target.value) })}
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  URL do Vídeo do Módulo 1 (YouTube / Vimeo / S3)
                </label>
                <input
                  type="url"
                  value={newTraining.videoUrl}
                  onChange={(e) => setNewTraining({ ...newTraining, videoUrl: e.target.value })}
                  placeholder="https://www.youtube.com/embed/..."
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all"
              >
                Salvar e Publicar Trilha no LMS
              </button>
            </div>
          </form>
        )}

        {/* VISÃO DO COLABORADOR */}
        {activeTab === 'LEARNER' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* CATALOGO E LISTAGEM DE CURSOS */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Trilhas de Aprendizagem Disponíveis ({trainings.length})
              </h2>

              <div className="space-y-3">
                {trainings.map((t) => {
                  const prog = userProgress[t.id] || { progressPercent: 0, status: 'NOT_STARTED' };
                  const isSelected = selectedTraining?.id === t.id;

                  return (
                    <div
                      key={t.id}
                      onClick={() => {
                        setSelectedTraining(t);
                        setActiveModuleIndex(0);
                        setQuizScore(null);
                      }}
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/60 border-accent ring-1 ring-accent shadow-sm'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-bold text-accent bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {t.category}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">{t.workloadHours}h carga</span>
                      </div>

                      <h3 className="font-bold text-slate-800 text-sm mb-1">{t.title}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2 mb-3">{t.description}</p>

                      {/* Barra de Progresso (%) */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-semibold">
                          <span className="text-slate-500">Progresso</span>
                          <span className={prog.status === 'COMPLETED' ? 'text-emerald-600 font-mono font-bold' : 'text-accent font-mono font-bold'}>
                            {prog.progressPercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                          <div
                            className={`h-full transition-all duration-500 ${
                              prog.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-accent'
                            }`}
                            style={{ width: `${prog.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Botão de Ver Certificado (Se Concluído) */}
                      {prog.status === 'COMPLETED' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingCertificate({
                              trainingTitle: t.title,
                              studentName: profile?.fullName || 'Colaborador',
                              workload: t.workloadHours,
                              completedAt: prog.completedAt || new Date().toISOString(),
                              code: prog.certificateCode || 'CERT-8891-A',
                            });
                          }}
                          className="mt-3 w-full py-1.5 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Award className="w-4 h-4 text-emerald-600" />
                          <span>Visualizar Certificado Digital</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* PLAYER DE VÍDEO, APOSTILA E QUESTIONÁRIO */}
            {selectedTraining && (
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
                
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-base font-bold text-slate-800">{selectedTraining.title}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Módulo {activeModuleIndex + 1} de {selectedTraining.modules.length}:{' '}
                      <span className="text-accent font-bold">
                        {selectedTraining.modules[activeModuleIndex]?.title}
                      </span>
                    </p>
                  </div>

                  {/* Seletor de Módulo */}
                  <div className="flex items-center gap-1">
                    {selectedTraining.modules.map((mod, idx) => (
                      <button
                        key={mod.id}
                        onClick={() => {
                          setActiveModuleIndex(idx);
                          setQuizScore(null);
                        }}
                        className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all ${
                          activeModuleIndex === idx
                            ? 'bg-accent text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PLAYER DE VÍDEO */}
                <div className="aspect-video w-full bg-slate-900 rounded-xl overflow-hidden border border-slate-200 shadow-sm relative">
                  {selectedTraining.modules[activeModuleIndex]?.videoUrl ? (
                    <iframe
                      src={selectedTraining.modules[activeModuleIndex].videoUrl}
                      title={selectedTraining.modules[activeModuleIndex].title}
                      className="w-full h-full border-none"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                      <Video className="w-8 h-8 text-slate-400" />
                      <p className="text-xs font-semibold">Vídeo demonstrativo do treinamento</p>
                    </div>
                  )}
                </div>

                {/* RECURSO PDF APOSTILA */}
                {selectedTraining.modules[activeModuleIndex]?.pdfUrl && (
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">Material de Apoio (PDF)</span>
                        <span className="text-[11px] text-slate-500">Baixe a apostila complementar do módulo</span>
                      </div>
                    </div>
                    <a
                      href={selectedTraining.modules[activeModuleIndex].pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </a>
                  </div>
                )}

                {/* QUESTIONÁRIO DE FIXAÇÃO */}
                {selectedTraining.modules[activeModuleIndex]?.quiz && (
                  <form onSubmit={handleQuizSubmit} className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                      <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
                        <PenTool className="w-4 h-4 text-indigo-600" />
                        <span>Questionário de Fixação do Módulo</span>
                      </h3>
                      <span className="text-xs text-amber-600 font-bold">Nota mínima: 70%</span>
                    </div>

                    {selectedTraining.modules[activeModuleIndex].quiz?.map((q) => (
                      <div key={q.id} className="space-y-2">
                        <p className="text-xs font-bold text-slate-800">{q.question}</p>
                        <div className="space-y-1.5 pl-2">
                          {q.options.map((opt, optIdx) => (
                            <label
                              key={optIdx}
                              className={`flex items-center gap-2.5 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                                selectedAnswers[q.id] === optIdx
                                  ? 'bg-blue-50 border-accent text-slate-800 font-semibold'
                                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={selectedAnswers[q.id] === optIdx}
                                onChange={() => setSelectedAnswers({ ...selectedAnswers, [q.id]: optIdx })}
                                className="text-accent focus:ring-0"
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}

                    {/* Resultado do Quiz */}
                    {quizScore !== null && (
                      <div
                        className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
                          quizScore >= 70
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-red-50 border-red-200 text-red-800'
                        }`}
                      >
                        <span>
                          {quizScore >= 70
                            ? `Parabéns! Você obteve ${quizScore}% no teste de fixação!`
                            : `Sua nota foi ${quizScore}%. Tente novamente para atingir 70%.`}
                        </span>
                        <span className="font-mono">{quizScore}%</span>
                      </div>
                    )}

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-sm transition-all"
                      >
                        Finalizar Teste de Fixação
                      </button>
                    </div>
                  </form>
                )}

                {/* PAINEL DE TELEMETRIA xAPI / SCORM */}
                <div className="bg-slate-900 text-white p-4 rounded-xl space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-bold text-slate-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      Telemetria de Eventos SCORM / xAPI (Tin Can)
                    </span>
                    <button
                      type="button"
                      onClick={() => emitXAPIStatement('experienced', `${selectedTraining.title} - ${selectedTraining.modules[activeModuleIndex].title}`)}
                      className="px-2.5 py-1 bg-accent hover:bg-accent-hover rounded text-[11px] font-bold text-white transition-colors"
                    >
                      + Simular Interação xAPI
                    </button>
                  </div>

                  <div className="space-y-1.5 font-mono text-[11px] max-h-32 overflow-y-auto">
                    {xapiStatements.map((stmt, idx) => (
                      <div key={idx} className="flex justify-between text-slate-400 bg-slate-800/60 p-1.5 rounded">
                        <span>[{stmt.timestamp}] <strong>{stmt.actor}</strong> {stmt.verb} <em>"{stmt.objectName}"</em></span>
                        <span className="text-emerald-400 font-bold">{stmt.result?.success ? '✓ 100%' : 'SENT'}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

        {/* ABA: RELATÓRIO DE DESENVOLVIMENTO POR COMPETÊNCIAS */}
        {activeTab === 'COMPETENCIAS' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Horas de Treinamento Acumuladas</span>
                <p className="text-xl font-extrabold text-slate-800 font-mono mt-1">18 Horas</p>
                <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">100% de conformidade com a meta anual</span>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Competências Desenvolvidas</span>
                <p className="text-xl font-extrabold text-purple-600 font-mono mt-1">6 Competências</p>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Mapeadas com a Matriz de Carreira</span>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase">Acurácia Média nos Quizzes</span>
                <p className="text-xl font-extrabold text-accent font-mono mt-1">94.5%</p>
                <span className="text-[10px] text-slate-500 mt-0.5 block">Média de aprovação em primeira tentativa</span>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                Proficiência Adquirida por Competência Organizacional
              </h3>

              <div className="space-y-4">
                {[
                  { name: 'Segurança da Informação & LGPD', category: 'Compliance & Legal', hours: 6, score: 98, level: 4 },
                  { name: 'Liderança Estratégica & Feedback', category: 'Liderança', hours: 8, score: 92, level: 4 },
                  { name: 'Arquitetura e Engenharia de Software', category: 'Técnica', hours: 4, score: 95, level: 5 },
                  { name: 'Cultura Organizacional & Ética', category: 'Geral', hours: 2, score: 100, level: 5 },
                ].map((c, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <div>
                        <strong className="text-slate-800">{c.name}</strong>
                        <span className="text-slate-400 text-[11px] block">{c.category} • {c.hours} horas dedicadas</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-accent font-mono">{c.score}% Acurácia</span>
                        <span className="text-[10px] text-slate-500 block">Nível de Proficiência: {c.level}/5</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${c.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MODAL DE EMISSÃO DE CERTIFICADO DIGITAL */}
        {viewingCertificate && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-2xl rounded-xl p-8 shadow-lg space-y-6 relative overflow-hidden text-slate-800">
              
              <div className="border-4 border-double border-amber-400 p-6 rounded-xl bg-slate-50 text-center space-y-4">
                <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full mx-auto flex items-center justify-center">
                  <Award className="w-6 h-6 text-amber-700" />
                </div>
                <h3 className="text-xs uppercase font-bold tracking-widest text-amber-700">
                  CERTIFICADO DIGITAL DE CONCLUSÃO DE TREINAMENTO
                </h3>

                <p className="text-xs text-slate-500">Certificamos para os devidos fins que</p>
                <h2 className="text-2xl font-bold text-slate-800 tracking-tight">{viewingCertificate.studentName}</h2>

                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  concluiu com êxito a Trilha de Capacitação Corporativa{' '}
                  <strong className="text-accent">"{viewingCertificate.trainingTitle}"</strong> com carga horária total de{' '}
                  <strong className="text-slate-800 font-mono">{viewingCertificate.workload} horas</strong>.
                </p>

                <div className="pt-4 flex justify-between items-center text-[11px] font-mono text-slate-500 border-t border-slate-200">
                  <div>Data: {new Date(viewingCertificate.completedAt).toLocaleDateString('pt-BR')}</div>
                  <div className="text-amber-700 font-bold">{viewingCertificate.code}</div>
                </div>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setViewingCertificate(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Fechar
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Imprimir / Salvar PDF</span>
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default LMSTrainingScreen;
