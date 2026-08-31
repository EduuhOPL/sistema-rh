import React, { useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { InteractiveNineBoxGrid } from './desempenho/InteractiveNineBoxGrid';
import { BarChart3 } from 'lucide-react';
import { MotionContainer, MotionItem, MotionCard } from './ui/motion/MotionWrapper';

// ==============================================================================
// TIPOS E INTERFACES DA MATRIZ 9-BOX, AVALIAÇÃO E PDI
// ==============================================================================

export type EvaluationType = 'AUTOAVALIACAO' | 'GESTOR' | '360';

export interface NineBoxEmployee {
  id: string;
  fullName: string;
  cargo: string;
  departamento: string;
  avatarUrl: string;
  performanceScore: number; // 1 a 5 (1: Baixo, 3: Médio, 5: Alto)
  potentialScore: number;   // 1 a 5 (1: Baixo, 3: Médio, 5: Alto)
}

export interface PDIGoal {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: 'Técnica' | 'Comportamental' | 'Liderança' | 'Certificação';
  dueDate: string;         // YYYY-MM-DD
  status: 'NAO_INICIADO' | 'EM_ANDAMENTO' | 'CONCLUIDO';
  progressPercent: number;
}

const MOCK_PDI_GOALS: PDIGoal[] = [
  {
    id: 'pdi-1',
    userId: 'usr-101',
    title: 'Certificação AWS Solutions Architect Associate',
    description: 'Obter a certificação de arquitetura de nuvem para liderar a migração do sistema.',
    category: 'Certificação',
    dueDate: '2026-11-30',
    status: 'EM_ANDAMENTO',
    progressPercent: 65,
  },
  {
    id: 'pdi-2',
    userId: 'usr-101',
    title: 'Curso de Comunicação Não-Violenta e Liderança',
    description: 'Concluir os módulos do LMS interno focados em gestão de conflitos e feedbacks.',
    category: 'Liderança',
    dueDate: '2026-09-15',
    status: 'CONCLUIDO',
    progressPercent: 100,
  },
  {
    id: 'pdi-3',
    userId: 'usr-101',
    title: 'Implementação da Suíte de Testes Automatizados E2E',
    description: 'Aumentar a cobertura de testes automatizados para 85% no repositório principal.',
    category: 'Técnica',
    dueDate: '2026-12-15',
    status: 'EM_ANDAMENTO',
    progressPercent: 40,
  },
];

export const PerformancePDIScreen: React.FC = () => {
  const { profile } = useAuth();
  
  // ----------------------------------------------------------------------------
  // ESTADOS DA TELA
  // ----------------------------------------------------------------------------
  const [activeSubTab, setActiveSubTab] = useState<'9BOX' | 'EVALUATION' | 'PDI'>('9BOX');
  const [pdiGoals, setPdiGoals] = useState<PDIGoal[]>(MOCK_PDI_GOALS);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);

  // Formulário de Nova Avaliação
  const [evalForm, setEvalForm] = useState({
    cycleName: 'Ciclo Anual de Desempenho 2026',
    evalType: 'GESTOR' as EvaluationType,
    evaluatedId: 'usr-101',
    performance: 4,
    potential: 4,
    comments: '',
  });

  // Formulário de Novo PDI
  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    category: 'Técnica' as PDIGoal['category'],
    dueDate: '2026-12-31',
  });

  const [toast, setToast] = useState<string | null>(null);

  // Submeter Avaliação de Desempenho
  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    setToast(`Avaliação de Desempenho registrada com sucesso para o Ciclo 2026!`);
    setTimeout(() => setToast(null), 4000);
    setActiveSubTab('9BOX');
  };

  // Submeter Nova Meta de PDI
  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const newGoal: PDIGoal = {
      id: `pdi-${Date.now()}`,
      userId: profile?.id || 'usr-101',
      title: goalForm.title,
      description: goalForm.description,
      category: goalForm.category,
      dueDate: goalForm.dueDate,
      status: 'EM_ANDAMENTO',
      progressPercent: 10,
    };

    setPdiGoals((prev) => [...prev, newGoal]);
    setIsGoalModalOpen(false);
    setGoalForm({ title: '', description: '', category: 'Técnica', dueDate: '2026-12-31' });
    setToast('Nova meta de PDI adicionada ao plano de desenvolvimento!');
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <MotionContainer className="space-y-6 font-sans text-ink selection:bg-accent selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO MÓDULO */}
        <MotionItem>
          <header className="bg-app-surface border border-line rounded-lg p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-xl font-bold text-ink tracking-tight flex items-center gap-2.5">
                <span className="p-2 bg-accent-soft text-accent rounded-md border border-accent/20">
                  <BarChart3 className="w-5 h-5" />
                </span>
                Avaliação de Desempenho, Matriz 9-Box & PDI
              </h1>
              <p className="text-xs text-ink-muted mt-1 font-normal">
                Mapeamento de talentos, ciclos de avaliação 360° e Plano de Desenvolvimento Individual.
              </p>
            </div>

            {/* Abas Alternadoras com Mola */}
            <div className="flex items-center gap-1.5 bg-app-raised p-1 rounded-lg border border-line">
              <button
                onClick={() => setActiveSubTab('9BOX')}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeSubTab === '9BOX' ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {activeSubTab === '9BOX' && (
                  <m.div
                    layoutId="pdi-tab-indicator"
                    className="absolute inset-0 bg-accent rounded-md shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">Matriz 9-Box</span>
              </button>

              <button
                onClick={() => setActiveSubTab('EVALUATION')}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeSubTab === 'EVALUATION' ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {activeSubTab === 'EVALUATION' && (
                  <m.div
                    layoutId="pdi-tab-indicator"
                    className="absolute inset-0 bg-accent rounded-md shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">Nova Avaliação</span>
              </button>

              <button
                onClick={() => setActiveSubTab('PDI')}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeSubTab === 'PDI' ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {activeSubTab === 'PDI' && (
                  <m.div
                    layoutId="pdi-tab-indicator"
                    className="absolute inset-0 bg-accent rounded-md shadow-xs"
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative z-10">Meu PDI</span>
              </button>
            </div>
          </header>
        </MotionItem>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <MotionItem>
            <div className="p-4 bg-ok-soft border border-ok/20 text-ok-text rounded-lg text-xs font-semibold flex justify-between shadow-xs">
              <span>{toast}</span>
              <button onClick={() => setToast(null)}>✕</button>
            </div>
          </MotionItem>
        )}

        {/* VISÃO MATRIZ 9-BOX */}
        {activeSubTab === '9BOX' && (
          <MotionItem>
            <InteractiveNineBoxGrid />
          </MotionItem>
        )}

        {/* FORMULÁRIO DE AVALIAÇÃO */}
        {activeSubTab === 'EVALUATION' && (
          <MotionItem>
            <form onSubmit={handleSaveEvaluation} className="bg-app-surface border border-line rounded-lg p-6 shadow-xs space-y-6">
              <div className="border-b border-line pb-4">
                <h2 className="text-base font-bold text-ink">Novo Lançamento de Avaliação de Desempenho</h2>
                <p className="text-xs text-ink-muted mt-0.5">Preencha as pontuações do colaborador para compor a Matriz 9-Box.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">
                    Nome do Ciclo de Avaliação *
                  </label>
                  <input
                    type="text"
                    required
                    value={evalForm.cycleName}
                    onChange={(e) => setEvalForm({ ...evalForm, cycleName: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">
                    Tipo de Avaliação *
                  </label>
                  <select
                    value={evalForm.evalType}
                    onChange={(e) => setEvalForm({ ...evalForm, evalType: e.target.value as EvaluationType })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="AUTOAVALIACAO">Autoavaliação do Colaborador</option>
                    <option value="GESTOR">Avaliação pelo Gestor Direto</option>
                    <option value="360">Avaliação 360° (Pares e Equipe)</option>
                  </select>
                </div>

                {/* Slider de Desempenho */}
                <div className="bg-app-raised p-4 rounded-lg border border-line space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-ink uppercase tracking-wider text-[11px]">Nota de Desempenho</span>
                    <span className="font-mono font-bold text-accent text-sm tabular-nums">{evalForm.performance}.0 / 5.0</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={evalForm.performance}
                    onChange={(e) => setEvalForm({ ...evalForm, performance: Number(e.target.value) })}
                    className="w-full accent-accent cursor-pointer"
                  />
                </div>

                {/* Slider de Potencial */}
                <div className="bg-app-raised p-4 rounded-lg border border-line space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-ink uppercase tracking-wider text-[11px]">Nota de Potencial</span>
                    <span className="font-mono font-bold text-ok text-sm tabular-nums">{evalForm.potential}.0 / 5.0</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={evalForm.potential}
                    onChange={(e) => setEvalForm({ ...evalForm, potential: Number(e.target.value) })}
                    className="w-full accent-ok cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-ink-muted mb-1">
                    Parecer Qualitativo e Feedback *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={evalForm.comments}
                    onChange={(e) => setEvalForm({ ...evalForm, comments: e.target.value })}
                    placeholder="Comentários sobre entregas, comportamento e oportunidades..."
                    className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors"
                >
                  Salvar Avaliação
                </button>
              </div>
            </form>
          </MotionItem>
        )}

        {/* PLANO DE DESENVOLVIMENTO INDIVIDUAL (PDI) */}
        {activeSubTab === 'PDI' && (
          <MotionItem>
            <div className="bg-app-surface border border-line rounded-lg p-6 shadow-xs space-y-6">
              
              <div className="flex justify-between items-center border-b border-line pb-4">
                <div>
                  <h2 className="text-base font-bold text-ink">Plano de Desenvolvimento Individual (PDI)</h2>
                  <p className="text-xs text-ink-muted mt-0.5 font-normal">Acompanhamento das metas de evolução profissional e carreira do colaborador.</p>
                </div>

                <button
                  onClick={() => setIsGoalModalOpen(true)}
                  className="px-4 py-2 bg-accent hover:bg-accent-hover rounded-md text-xs font-bold text-white shadow-xs transition-colors"
                >
                  + Adicionar Nova Meta de PDI
                </button>
              </div>

              {/* LISTA DE METAS DE PDI */}
              <div className="space-y-3">
                {pdiGoals.map((goal) => (
                  <MotionCard key={goal.id} className="p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold text-accent bg-accent-soft px-2 py-0.5 rounded border border-accent/20">
                          {goal.category}
                        </span>
                        <h3 className="text-sm font-bold text-ink mt-1.5">{goal.title}</h3>
                      </div>

                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded border ${
                        goal.status === 'CONCLUIDO'
                          ? 'bg-ok-soft text-ok border-ok/30'
                          : 'bg-warn-soft text-warn border-warn/30'
                      }`}>
                        {goal.status === 'CONCLUIDO' ? 'Concluído' : 'Em Andamento'}
                      </span>
                    </div>

                    <p className="text-xs text-ink-muted font-normal">{goal.description}</p>

                    <div className="flex items-center justify-between pt-2 border-t border-line">
                      <span className="text-xs text-ink-muted font-mono">
                        Prazo Limite: <strong className="text-ink">{goal.dueDate}</strong>
                      </span>

                      <div className="flex items-center gap-3 w-48">
                        <div className="flex-1 h-2 bg-app-sunk rounded-full overflow-hidden">
                          <m.div
                            initial={{ width: 0 }}
                            animate={{ width: `${goal.progressPercent}%` }}
                            transition={{ duration: 0.6, ease: 'easeOut' }}
                            className="h-full bg-accent rounded-full"
                          />
                        </div>
                        <span className="text-xs font-mono font-bold text-accent tabular-nums">{goal.progressPercent}%</span>
                      </div>
                    </div>
                  </MotionCard>
                ))}
              </div>

            </div>
          </MotionItem>
        )}

        {/* MODAL DE CADASTRO DE META DE PDI */}
        <AnimatePresence>
          {isGoalModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
              <m.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2 }}
                className="bg-app-surface border border-line w-full max-w-lg rounded-lg p-6 shadow-lg space-y-4 text-ink"
              >
                <div className="flex justify-between items-center pb-3 border-b border-line">
                  <h3 className="text-base font-bold text-ink">Cadastrar Nova Meta de PDI</h3>
                  <button onClick={() => setIsGoalModalOpen(false)} className="text-ink-faint hover:text-ink">✕</button>
                </div>

                <form onSubmit={handleCreateGoal} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Título da Meta *</label>
                    <input
                      type="text"
                      required
                      value={goalForm.title}
                      onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                      placeholder="Ex: Certificação AWS ou Curso de Liderança..."
                      className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Categoria</label>
                    <select
                      value={goalForm.category}
                      onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value as any })}
                      className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                    >
                      <option value="Técnica">Técnica</option>
                      <option value="Comportamental">Comportamental</option>
                      <option value="Liderança">Liderança</option>
                      <option value="Certificação">Certificação</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Descrição e Plano de Ação *</label>
                    <textarea
                      rows={3}
                      required
                      value={goalForm.description}
                      onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                      placeholder="Descreva as etapas para conclusão..."
                      className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1">Data Limite / Prazo *</label>
                    <input
                      type="date"
                      required
                      value={goalForm.dueDate}
                      onChange={(e) => setGoalForm({ ...goalForm, dueDate: e.target.value })}
                      className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-line">
                    <button
                      type="button"
                      onClick={() => setIsGoalModalOpen(false)}
                      className="px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-app-raised rounded-md"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors"
                    >
                      Salvar Meta
                    </button>
                  </div>
                </form>
              </m.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </MotionContainer>
  );
};

export default PerformancePDIScreen;
