import React, { useState } from 'react';
import { m, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useEvaluations } from '../hooks/useEvaluations';
import { InteractiveNineBoxGrid } from './desempenho/InteractiveNineBoxGrid';
import { useNineBoxData, useSubmitEvaluation } from './desempenho/usePerformanceData';
import { BarChart3 } from 'lucide-react';
import { MotionContainer, MotionItem, MotionCard } from './ui/motion/MotionWrapper';
import { PdiGoal } from '../types/rh';

export type EvaluationType = 'AUTOAVALIACAO' | 'GESTOR' | '360';

export const PerformancePDIScreen: React.FC = () => {
  const { profile } = useAuth();
  const { goals: pdiGoals, addGoal, toggleGoalStatus } = useEvaluations();
  const { employees } = useNineBoxData();
  const { submitEvaluation } = useSubmitEvaluation();

  const [activeSubTab, setActiveSubTab] = useState<'9BOX' | 'EVALUATION' | 'PDI'>('9BOX');
  const [isGoalModalOpen, setIsGoalModalOpen] = useState<boolean>(false);
  const [isSavingEvaluation, setIsSavingEvaluation] = useState(false);

  const [evalForm, setEvalForm] = useState({
    cycleName: 'Ciclo Anual de Desempenho 2026',
    evalType: 'GESTOR' as EvaluationType,
    evaluatedId: '',
    performance: 4,
    potential: 4,
    comments: '',
    notifyEmployee: false,
  });

  const [goalForm, setGoalForm] = useState({
    title: '',
    description: '',
    category: 'Técnica' as PdiGoal['category'],
    dueDate: '2026-12-31',
  });

  const [toast, setToast] = useState<string | null>(null);

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalForm.evaluatedId) {
      setToast('Selecione o colaborador avaliado.');
      setTimeout(() => setToast(null), 4000);
      return;
    }

    setIsSavingEvaluation(true);
    try {
      await submitEvaluation({
        cycleName: evalForm.cycleName,
        evaluationType: evalForm.evalType,
        evaluatedId: evalForm.evaluatedId,
        performance: evalForm.performance,
        potential: evalForm.potential,
        comments: evalForm.comments,
        notifyEmployee: evalForm.notifyEmployee,
      });
      setToast(
        evalForm.notifyEmployee
          ? 'Avaliação de Desempenho registrada e colaborador notificado por e-mail!'
          : 'Avaliação de Desempenho registrada com sucesso!'
      );
      setTimeout(() => setToast(null), 4000);
      setActiveSubTab('9BOX');
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível salvar a avaliação.');
      setTimeout(() => setToast(null), 4000);
    } finally {
      setIsSavingEvaluation(false);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;

    try {
      await addGoal({
        user_id: profile.id,
        title: goalForm.title,
        description: goalForm.description,
        category: goalForm.category,
        due_date: goalForm.dueDate,
        status: 'EM_ANDAMENTO',
      });
      setIsGoalModalOpen(false);
      setGoalForm({ title: '', description: '', category: 'Técnica', dueDate: '2026-12-31' });
      setToast('Nova meta de PDI adicionada ao plano de desenvolvimento!');
      setTimeout(() => setToast(null), 4000);
    } catch (err: any) {
      setToast(err?.message || 'Não foi possível salvar a meta.');
      setTimeout(() => setToast(null), 4000);
    }
  };

  const progressForStatus = (status: PdiGoal['status']) =>
    status === 'CONCLUIDO' ? 100 : status === 'EM_ANDAMENTO' ? 50 : 0;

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

            <div className="flex items-center gap-1.5 bg-app-raised p-1 rounded-lg border border-line">
              <button
                onClick={() => setActiveSubTab('9BOX')}
                className={`relative px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  activeSubTab === '9BOX' ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {activeSubTab === '9BOX' && (
                  <m.div layoutId="pdi-tab-indicator" className="absolute inset-0 bg-accent rounded-md shadow-xs" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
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
                  <m.div layoutId="pdi-tab-indicator" className="absolute inset-0 bg-accent rounded-md shadow-xs" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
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
                  <m.div layoutId="pdi-tab-indicator" className="absolute inset-0 bg-accent rounded-md shadow-xs" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
                )}
                <span className="relative z-10">Meu PDI</span>
              </button>
            </div>
          </header>
        </MotionItem>

        {toast && (
          <MotionItem>
            <div className="p-4 bg-ok-soft border border-ok/20 text-ok-text rounded-lg text-xs font-semibold flex justify-between shadow-xs">
              <span>{toast}</span>
              <button onClick={() => setToast(null)}>✕</button>
            </div>
          </MotionItem>
        )}

        {activeSubTab === '9BOX' && (
          <MotionItem>
            <InteractiveNineBoxGrid />
          </MotionItem>
        )}

        {activeSubTab === 'EVALUATION' && (
          <MotionItem>
            <form onSubmit={handleSaveEvaluation} className="bg-app-surface border border-line rounded-lg p-6 shadow-xs space-y-6">
              <div className="border-b border-line pb-4">
                <h2 className="text-base font-bold text-ink">Novo Lançamento de Avaliação de Desempenho</h2>
                <p className="text-xs text-ink-muted mt-0.5">Preencha as pontuações do colaborador para compor a Matriz 9-Box.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Colaborador Avaliado *</label>
                  <select
                    required
                    value={evalForm.evaluatedId}
                    onChange={(e) => setEvalForm({ ...evalForm, evaluatedId: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="">Selecione...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.name} — {emp.role}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Nome do Ciclo de Avaliação *</label>
                  <input
                    type="text"
                    required
                    value={evalForm.cycleName}
                    onChange={(e) => setEvalForm({ ...evalForm, cycleName: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Tipo de Avaliação *</label>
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
                  <label className="block text-xs font-bold text-ink-muted mb-1">Parecer Qualitativo e Feedback *</label>
                  <textarea
                    rows={3}
                    required
                    value={evalForm.comments}
                    onChange={(e) => setEvalForm({ ...evalForm, comments: e.target.value })}
                    placeholder="Comentários sobre entregas, comportamento e oportunidades..."
                    className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2 bg-app-raised p-3 rounded-lg border border-line">
                  <input
                    type="checkbox"
                    id="notify-employee"
                    checked={evalForm.notifyEmployee}
                    onChange={(e) => setEvalForm({ ...evalForm, notifyEmployee: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="notify-employee" className="text-xs font-semibold text-ink cursor-pointer">
                    Notificar o colaborador por e-mail sobre esta avaliação
                  </label>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isSavingEvaluation}
                  className="px-5 py-2.5 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors disabled:opacity-60"
                >
                  {isSavingEvaluation ? 'Salvando...' : 'Salvar Avaliação'}
                </button>
              </div>
            </form>
          </MotionItem>
        )}

        {activeSubTab === 'PDI' && (
          <MotionItem>
            <div className="bg-app-surface border border-line rounded-lg p-6 shadow-xs space-y-6">
              <div className="flex justify-between items-center border-b border-line pb-4">
                <div>
                  <h2 className="text-base font-bold text-ink">Plano de Desenvolvimento Individual (PDI)</h2>
                  <p className="text-xs text-ink-muted mt-0.5 font-normal">Acompanhamento das suas metas de evolução profissional e carreira.</p>
                </div>

                <button
                  onClick={() => setIsGoalModalOpen(true)}
                  className="px-4 py-2 bg-accent hover:bg-accent-hover rounded-md text-xs font-bold text-white shadow-xs transition-colors"
                >
                  + Adicionar Nova Meta de PDI
                </button>
              </div>

              {pdiGoals.length === 0 ? (
                <p className="text-xs text-ink-muted text-center py-8">Nenhuma meta de PDI cadastrada ainda.</p>
              ) : (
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

                        <button
                          onClick={() => toggleGoalStatus(goal)}
                          className={`text-xs font-bold px-2.5 py-0.5 rounded border transition-colors ${
                            goal.status === 'CONCLUIDO'
                              ? 'bg-ok-soft text-ok border-ok/30'
                              : goal.status === 'EM_ANDAMENTO'
                              ? 'bg-warn-soft text-warn border-warn/30'
                              : 'bg-app-raised text-ink-muted border-line'
                          }`}
                        >
                          {goal.status === 'CONCLUIDO' ? 'Concluído' : goal.status === 'EM_ANDAMENTO' ? 'Em Andamento' : 'Não Iniciado'}
                        </button>
                      </div>

                      <p className="text-xs text-ink-muted font-normal">{goal.description}</p>

                      <div className="flex items-center justify-between pt-2 border-t border-line">
                        <span className="text-xs text-ink-muted font-mono">
                          Prazo Limite: <strong className="text-ink">{goal.due_date}</strong>
                        </span>

                        <div className="flex items-center gap-3 w-48">
                          <div className="flex-1 h-2 bg-app-sunk rounded-full overflow-hidden">
                            <m.div
                              initial={{ width: 0 }}
                              animate={{ width: `${progressForStatus(goal.status)}%` }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                              className="h-full bg-accent rounded-full"
                            />
                          </div>
                          <span className="text-xs font-mono font-bold text-accent tabular-nums">{progressForStatus(goal.status)}%</span>
                        </div>
                      </div>
                    </MotionCard>
                  ))}
                </div>
              )}
            </div>
          </MotionItem>
        )}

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
