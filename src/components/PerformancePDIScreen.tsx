import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { InteractiveNineBoxGrid } from './desempenho/InteractiveNineBoxGrid';
import { BarChart3 } from 'lucide-react';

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

const MOCK_NINE_BOX_EMPLOYEES: NineBoxEmployee[] = [
  {
    id: 'usr-101',
    fullName: 'Eduardo Souza',
    cargo: 'Engenheiro de Software Sênior',
    departamento: 'Tecnologia da Informação',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150',
    performanceScore: 4.8, // Alto
    potentialScore: 4.5,   // Alto (Top Talent / Estrela)
  },
  {
    id: 'usr-102',
    fullName: 'Mariana Oliveira',
    cargo: 'Analista de RH Pleno',
    departamento: 'Recursos Humanos',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
    performanceScore: 4.2, // Alto
    potentialScore: 3.5,   // Médio (Forte Desempenho)
  },
  {
    id: 'usr-103',
    fullName: 'Carlos Eduardo Santos',
    cargo: 'Gerente de Engenharia',
    departamento: 'Tecnologia da Informação',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
    performanceScore: 3.8, // Médio
    potentialScore: 4.2,   // Alto (Forte Potencial)
  },
  {
    id: 'usr-104',
    fullName: 'Beatriz Lima',
    cargo: 'UX/UI Designer',
    departamento: 'Produto & Design',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=150',
    performanceScore: 3.2, // Médio
    potentialScore: 3.1,   // Médio (Mantenedor / Essencial)
  },
  {
    id: 'usr-105',
    fullName: 'Lucas Mendes',
    cargo: 'Analista Financeiro',
    departamento: 'Financeiro',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
    performanceScore: 2.2, // Baixo
    potentialScore: 4.1,   // Alto (Enigma / Destaque Futuro)
  },
];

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

  // Mapeia colaborador para o quadrante 9-Box (X: 1-3 Desempenho, Y: 1-3 Potencial)
  const getQuadrantIndex = (score: number) => {
    if (score < 3.0) return 1; // Baixo
    if (score < 4.2) return 2; // Médio
    return 3;                  // Alto
  };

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
    <div className="space-y-6 font-sans text-slate-800 selection:bg-[#20a8d8] selection:text-white">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER DO MÓDULO */}
        <header className="bg-white border border-slate-200 rounded p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2.5">
              <span className="p-2 bg-blue-50 text-[#2563EB] rounded-lg border border-blue-100">
                <BarChart3 className="w-5 h-5 text-[#2563EB]" />
              </span>
              Avaliação de Desempenho, Matriz 9-Box & PDI
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Mapeamento de talentos, ciclos de avaliação 360° e Plano de Desenvolvimento Individual.
            </p>
          </div>

          {/* Abas Alternadoras das Visões */}
          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveSubTab('9BOX')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === '9BOX' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Matriz 9-Box
            </button>

            <button
              onClick={() => setActiveSubTab('EVALUATION')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'EVALUATION' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Nova Avaliação
            </button>

            <button
              onClick={() => setActiveSubTab('PDI')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeSubTab === 'PDI' ? 'bg-[#2563EB] text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              Meu PDI
            </button>
          </div>
        </header>

        {/* TOAST DE FEEDBACK */}
        {toast && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded text-xs font-semibold flex justify-between shadow-sm">
            <span>{toast}</span>
            <button onClick={() => setToast(null)}>✕</button>
          </div>
        )}

        {/* VISÃO MATRIZ 9-BOX */}
        {activeSubTab === '9BOX' && <InteractiveNineBoxGrid />}

        {/* FORMULÁRIO DE AVALIAÇÃO */}
        {activeSubTab === 'EVALUATION' && (
          <form onSubmit={handleSaveEvaluation} className="bg-white border border-slate-200 rounded p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-base font-bold text-slate-800">Novo Lançamento de Avaliação de Desempenho</h2>
              <p className="text-xs text-slate-500">Preencha as pontuações do colaborador para compor a Matriz 9-Box.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Nome do Ciclo de Avaliação *
                </label>
                <input
                  type="text"
                  required
                  value={evalForm.cycleName}
                  onChange={(e) => setEvalForm({ ...evalForm, cycleName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Tipo de Avaliação *
                </label>
                <select
                  value={evalForm.evalType}
                  onChange={(e) => setEvalForm({ ...evalForm, evalType: e.target.value as EvaluationType })}
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#20a8d8]"
                >
                  <option value="AUTOAVALIACAO">Autoavaliação do Colaborador</option>
                  <option value="GESTOR">Avaliação pelo Gestor Direto</option>
                  <option value="360">Avaliação 360° (Pares e Equipe)</option>
                </select>
              </div>

              {/* Slider de Desempenho */}
              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700 uppercase">Nota de Desempenho</span>
                  <span className="font-mono font-bold text-[#20a8d8] text-sm">{evalForm.performance}.0 / 5.0</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={evalForm.performance}
                  onChange={(e) => setEvalForm({ ...evalForm, performance: Number(e.target.value) })}
                  className="w-full accent-[#20a8d8] cursor-pointer"
                />
              </div>

              {/* Slider de Potencial */}
              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-slate-700 uppercase">Nota de Potencial</span>
                  <span className="font-mono font-bold text-emerald-600 text-sm">{evalForm.potential}.0 / 5.0</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={evalForm.potential}
                  onChange={(e) => setEvalForm({ ...evalForm, potential: Number(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Parecer Qualitativo e Feedback *
                </label>
                <textarea
                  rows={3}
                  required
                  value={evalForm.comments}
                  onChange={(e) => setEvalForm({ ...evalForm, comments: e.target.value })}
                  placeholder="Comentários sobre entregas, comportamento e oportunidades..."
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-[#20a8d8]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm transition-all"
              >
                Salvar Avaliação
              </button>
            </div>
          </form>
        )}

        {/* PLANO DE DESENVOLVIMENTO INDIVIDUAL (PDI) */}
        {activeSubTab === 'PDI' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-6">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-800">Plano de Desenvolvimento Individual (PDI)</h2>
                <p className="text-xs text-slate-500">Acompanhamento das metas de evolução profissional e carreira do colaborador.</p>
              </div>

              <button
                onClick={() => setIsGoalModalOpen(true)}
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 rounded-xl text-xs font-bold text-white shadow-sm"
              >
                + Adicionar Nova Meta de PDI
              </button>
            </div>

            {/* LISTA DE METAS DE PDI */}
            <div className="space-y-4">
              {pdiGoals.map((goal) => (
                <div key={goal.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3 hover:border-slate-300 transition-all">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] font-bold text-[#2563EB] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {goal.category}
                      </span>
                      <h3 className="text-sm font-bold text-slate-800 mt-1">{goal.title}</h3>
                    </div>

                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                      goal.status === 'CONCLUIDO'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {goal.status === 'CONCLUIDO' ? 'Concluído' : 'Em Andamento'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600">{goal.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <span className="text-xs text-slate-500 font-mono">
                      Prazo Limite: <strong className="text-slate-800">{goal.dueDate}</strong>
                    </span>

                    <div className="flex items-center gap-3 w-48">
                      <div className="flex-1 h-2 bg-slate-200 rounded overflow-hidden">
                        <div className="h-full bg-[#2563EB] transition-all" style={{ width: `${goal.progressPercent}%` }} />
                      </div>
                      <span className="text-xs font-mono font-bold text-[#2563EB]">{goal.progressPercent}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* MODAL DE CADASTRO DE META DE PDI */}
        {isGoalModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 w-full max-w-lg rounded-xl p-6 shadow-lg space-y-4 text-slate-800">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-800">Cadastrar Nova Meta de PDI</h3>
                <button onClick={() => setIsGoalModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
              </div>

              <form onSubmit={handleCreateGoal} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Título da Meta *</label>
                  <input
                    type="text"
                    required
                    value={goalForm.title}
                    onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                    placeholder="Ex: Certificação AWS ou Curso de Liderança..."
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Categoria</label>
                  <select
                    value={goalForm.category}
                    onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value as any })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="Técnica">Técnica</option>
                    <option value="Comportamental">Comportamental</option>
                    <option value="Liderança">Liderança</option>
                    <option value="Certificação">Certificação</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Descrição e Plano de Ação *</label>
                  <textarea
                    rows={3}
                    required
                    value={goalForm.description}
                    onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                    placeholder="Descreva as etapas para conclusão..."
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 resize-none focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Data Limite / Prazo *</label>
                  <input
                    type="date"
                    required
                    value={goalForm.dueDate}
                    onChange={(e) => setGoalForm({ ...goalForm, dueDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                  <button onClick={() => setIsGoalModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl">
                    Cancelar
                  </button>
                  <button type="submit" className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#2563EB] hover:bg-blue-700 shadow-sm">
                    Salvar Meta
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default PerformancePDIScreen;
