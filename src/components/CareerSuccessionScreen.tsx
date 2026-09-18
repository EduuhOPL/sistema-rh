import React, { useState } from 'react';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { TrendingUp, Users, GitBranch, Sparkles, Plus, AlertCircle, X } from 'lucide-react';
import { ReadinessLevel } from '../types/rh';
import { useUIStore } from '../store/useUIStore';
import { useCareerSuccessionData } from './career/useCareerSuccessionData';

const INPUT_CLASS =
  'w-full bg-app-surface border border-line rounded-xl p-2.5 text-xs text-ink focus:outline-none focus:border-accent';
const LABEL_CLASS = 'block text-xs font-bold text-ink mb-1';

const EMPTY_LEVEL_FORM = {
  trackName: '',
  levelOrder: '1',
  roleTitle: '',
  salaryMin: '',
  salaryMax: '',
  description: '',
  competencies: [{ name: '', requiredLevel: '3' }],
};

const EMPTY_PLAN_FORM = {
  keyRoleTitle: '',
  currentIncumbentId: '',
  successorId: '',
  readiness: '1_A_2_ANOS' as ReadinessLevel,
  gapAnalysis: '',
  developmentActions: '',
};

export const CareerSuccessionScreen: React.FC = () => {
  const { careerLevels, successionPlans, employees, loading, error, createCareerLevel, createSuccessionPlan } =
    useCareerSuccessionData();
  const addNotification = useUIStore((s) => s.addNotification);
  const [activeTab, setActiveTab] = useState<'TRILHAS' | 'SUCESSAO'>('TRILHAS');

  const [levelModalOpen, setLevelModalOpen] = useState(false);
  const [levelForm, setLevelForm] = useState(EMPTY_LEVEL_FORM);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState(EMPTY_PLAN_FORM);
  const [saving, setSaving] = useState(false);

  const handleCreateLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    const salaryMin = Number(levelForm.salaryMin);
    const salaryMax = Number(levelForm.salaryMax);
    if (salaryMax < salaryMin) {
      addNotification({ type: 'error', message: 'O salário máximo não pode ser menor que o mínimo.' });
      return;
    }

    setSaving(true);
    try {
      await createCareerLevel({
        trackName: levelForm.trackName.trim(),
        levelOrder: Number(levelForm.levelOrder),
        roleTitle: levelForm.roleTitle.trim(),
        salaryMin,
        salaryMax,
        description: levelForm.description.trim(),
        competencies: levelForm.competencies
          .filter((c) => c.name.trim() !== '')
          .map((c) => ({ name: c.name.trim(), requiredLevel: Number(c.requiredLevel) })),
      });
      addNotification({ type: 'success', message: `Nível "${levelForm.roleTitle}" cadastrado na trilha.` });
      setLevelForm(EMPTY_LEVEL_FORM);
      setLevelModalOpen(false);
    } catch (err: any) {
      addNotification({ type: 'error', message: err?.message || 'Não foi possível cadastrar o nível.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (planForm.currentIncumbentId && planForm.currentIncumbentId === planForm.successorId) {
      addNotification({ type: 'error', message: 'O sucessor não pode ser a mesma pessoa que o titular atual.' });
      return;
    }

    setSaving(true);
    try {
      await createSuccessionPlan({
        keyRoleTitle: planForm.keyRoleTitle.trim(),
        currentIncumbentId: planForm.currentIncumbentId || null,
        successorId: planForm.successorId,
        readiness: planForm.readiness,
        gapAnalysis: planForm.gapAnalysis.trim(),
        developmentActions: planForm.developmentActions.trim(),
      });
      addNotification({ type: 'success', message: `Plano de sucessão de "${planForm.keyRoleTitle}" cadastrado.` });
      setPlanForm(EMPTY_PLAN_FORM);
      setPlanModalOpen(false);
    } catch (err: any) {
      addNotification({ type: 'error', message: err?.message || 'Não foi possível cadastrar o plano de sucessão.' });
    } finally {
      setSaving(false);
    }
  };

  const READINESS_BADGES: Record<ReadinessLevel, { label: string; variant: 'success' | 'warning' | 'info' | 'danger' }> = {
    PRONTO_AGORA: { label: 'Pronto Agora (0-6 meses)', variant: 'success' },
    '1_A_2_ANOS': { label: 'Em Desenvolvimento (1-2 anos)', variant: 'warning' },
    '3_MAIS_ANOS': { label: 'Longo Prazo (3+ anos)', variant: 'info' },
    EM_EMERGENCIA: { label: 'Substituto de Emergência', variant: 'danger' },
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2.5">
            <span className="p-2 bg-app-raised text-ink-muted rounded border border-line">
              <TrendingUp className="w-5 h-5 text-current" />
            </span>
            Plano de Carreira & Sucessão
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Mapeamento de competências, trilhas de crescimento profissional e gestão da continuidade de lideranças.
          </p>
        </div>
        {activeTab === 'TRILHAS' ? (
          <Button variant="primary" size="md" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setLevelModalOpen(true)}>
            Novo Nível de Carreira
          </Button>
        ) : (
          <Button variant="primary" size="md" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setPlanModalOpen(true)}>
            Novo Plano de Sucessão
          </Button>
        )}
      </div>

      {error && (
        <div className="bg-crit-soft border border-crit/20 text-crit-text p-3 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-crit shrink-0" />
          <span>Erro ao carregar dados de carreira: {error}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6">
        <button
          onClick={() => setActiveTab('TRILHAS')}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'TRILHAS'
              ? 'border-accent text-accent'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          Trilhas de Carreira & Faixas Salariais
        </button>
        <button
          onClick={() => setActiveTab('SUCESSAO')}
          className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'SUCESSAO'
              ? 'border-accent text-accent'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Matriz de Sucessão Corporativa ({successionPlans.length})
        </button>
      </div>

      {loading && <p className="text-xs text-slate-500 text-center py-8">Carregando...</p>}

      {/* Aba 1: Trilhas de Carreira */}
      {!loading && activeTab === 'TRILHAS' && (
        careerLevels.length === 0 ? (
          <div className="p-8 bg-white border border-dashed border-slate-200 rounded-xl text-center">
            <p className="text-sm font-bold text-slate-800">Nenhuma trilha de carreira cadastrada ainda.</p>
            <p className="text-xs text-slate-500 mt-1">Use "Novo Nível de Carreira" para criar o primeiro nível de uma trilha.</p>
          </div>
        ) : (
        <div className="space-y-4">
          <div className="bg-blue-50/60 border border-blue-200 p-4 rounded text-xs text-blue-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>Trilha Selecionada: <strong>{careerLevels[0]?.track_name}</strong></span>
            </div>
            <span className="font-semibold text-[11px] text-accent">{careerLevels.length} Níveis Definidos</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {careerLevels.map((lvl) => (
              <Card key={lvl.id} className="p-5 bg-white border-slate-200 space-y-4 relative flex flex-col justify-between hover:shadow-md transition-shadow">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[11px] font-bold text-slate-400">Nível {lvl.level_order}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">CLT</Badge>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900">{lvl.role_title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-3">{lvl.description}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">Faixa Salarial</span>
                    <strong className="text-xs text-emerald-600 font-mono">
                      R$ {lvl.salary_range_min.toLocaleString('pt-BR')} - {lvl.salary_range_max.toLocaleString('pt-BR')}
                    </strong>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold mb-1">Competências Chave</span>
                    <div className="space-y-1">
                      {lvl.required_competencies.map((comp, idx) => (
                        <div key={idx} className="flex justify-between items-center text-[11px] bg-slate-50 p-1 rounded">
                          <span className="text-slate-700 truncate">{comp.name}</span>
                          <span className="font-bold text-accent text-[10px]">Nível {comp.requiredLevel}/5</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
        )
      )}

      {/* Aba 2: Matriz de Sucessão */}
      {!loading && activeTab === 'SUCESSAO' && (
        successionPlans.length === 0 ? (
          <div className="p-8 bg-white border border-dashed border-slate-200 rounded-xl text-center">
            <p className="text-sm font-bold text-slate-800">Nenhum plano de sucessão cadastrado ainda.</p>
            <p className="text-xs text-slate-500 mt-1">Use "Novo Plano de Sucessão" para mapear o sucessor de um cargo crítico.</p>
          </div>
        ) :
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {successionPlans.map((plan) => {
              const badgeInfo = READINESS_BADGES[plan.readiness];
              return (
                <Card key={plan.id} className="p-5 bg-white border-slate-200 space-y-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="border-b border-slate-100 pb-3">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Cargo Crítico</span>
                    <h3 className="font-bold text-sm text-slate-900 mt-0.5">{plan.key_role_title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Titular atual: {plan.current_incumbent_name}</p>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded border border-slate-200 space-y-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-bold">Sucessor Identificado</span>
                        <h4 className="font-bold text-xs text-slate-900">{plan.successor_name}</h4>
                        <p className="text-[11px] text-slate-500">{plan.successor_cargo}</p>
                      </div>
                      <Badge variant={badgeInfo.variant} className="text-[10px]">
                        {badgeInfo.label}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-[11px] font-bold text-slate-600">Análise de Gaps:</span>
                      <p className="text-slate-600 mt-0.5 text-[11px] bg-slate-50/60 p-2 rounded border border-slate-100">
                        {plan.gap_analysis}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-600">Ações de Desenvolvimento (PDI):</span>
                      <p className="text-slate-600 mt-0.5 text-[11px] bg-slate-50/60 p-2 rounded border border-slate-100">
                        {plan.development_actions}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        isOpen={levelModalOpen}
        onClose={() => setLevelModalOpen(false)}
        title="Novo Nível de Carreira"
        description="Cadastre um nível dentro de uma trilha (níveis com o mesmo nome de trilha ficam agrupados)."
        size="lg"
      >
        <form onSubmit={handleCreateLevel} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className={LABEL_CLASS}>Nome da Trilha *</label>
              <input required className={INPUT_CLASS} value={levelForm.trackName} onChange={(e) => setLevelForm({ ...levelForm, trackName: e.target.value })} placeholder="Ex: Engenharia de Software" />
            </div>
            <div>
              <label className={LABEL_CLASS}>Ordem do Nível *</label>
              <input required type="number" min="1" className={INPUT_CLASS} value={levelForm.levelOrder} onChange={(e) => setLevelForm({ ...levelForm, levelOrder: e.target.value })} />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Cargo do Nível *</label>
            <input required className={INPUT_CLASS} value={levelForm.roleTitle} onChange={(e) => setLevelForm({ ...levelForm, roleTitle: e.target.value })} placeholder="Ex: Analista Pleno" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Salário Mínimo (R$) *</label>
              <input required type="number" min="0" step="0.01" className={INPUT_CLASS} value={levelForm.salaryMin} onChange={(e) => setLevelForm({ ...levelForm, salaryMin: e.target.value })} />
            </div>
            <div>
              <label className={LABEL_CLASS}>Salário Máximo (R$) *</label>
              <input required type="number" min="0" step="0.01" className={INPUT_CLASS} value={levelForm.salaryMax} onChange={(e) => setLevelForm({ ...levelForm, salaryMax: e.target.value })} />
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Descrição</label>
            <textarea rows={2} className={INPUT_CLASS} value={levelForm.description} onChange={(e) => setLevelForm({ ...levelForm, description: e.target.value })} />
          </div>

          <div className="space-y-2">
            <label className={LABEL_CLASS}>Competências Chave</label>
            {levelForm.competencies.map((comp, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  className={INPUT_CLASS}
                  placeholder="Ex: Comunicação"
                  value={comp.name}
                  onChange={(e) => {
                    const next = [...levelForm.competencies];
                    next[idx] = { ...comp, name: e.target.value };
                    setLevelForm({ ...levelForm, competencies: next });
                  }}
                />
                <select
                  className={`${INPUT_CLASS} w-28 shrink-0`}
                  value={comp.requiredLevel}
                  onChange={(e) => {
                    const next = [...levelForm.competencies];
                    next[idx] = { ...comp, requiredLevel: e.target.value };
                    setLevelForm({ ...levelForm, competencies: next });
                  }}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>Nível {n}/5</option>
                  ))}
                </select>
                {levelForm.competencies.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remover competência"
                    className="p-2 text-ink-muted hover:text-crit"
                    onClick={() => setLevelForm({ ...levelForm, competencies: levelForm.competencies.filter((_, i) => i !== idx) })}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="text-[11px] font-semibold text-accent hover:underline"
              onClick={() => setLevelForm({ ...levelForm, competencies: [...levelForm.competencies, { name: '', requiredLevel: '3' }] })}
            >
              + Adicionar competência
            </button>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button type="button" variant="outline" size="sm" onClick={() => setLevelModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>{saving ? 'Salvando...' : 'Cadastrar Nível'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title="Novo Plano de Sucessão"
        description="Mapeie o sucessor de um cargo crítico, o prazo de prontidão e o plano de desenvolvimento."
        size="lg"
      >
        <form onSubmit={handleCreatePlan} className="space-y-4 text-xs">
          <div>
            <label className={LABEL_CLASS}>Cargo Crítico *</label>
            <input required className={INPUT_CLASS} value={planForm.keyRoleTitle} onChange={(e) => setPlanForm({ ...planForm, keyRoleTitle: e.target.value })} placeholder="Ex: Gerente de Tecnologia" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>Titular Atual</label>
              <select className={INPUT_CLASS} value={planForm.currentIncumbentId} onChange={(e) => setPlanForm({ ...planForm, currentIncumbentId: e.target.value })}>
                <option value="">Não definido</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.fullName} — {emp.cargo}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL_CLASS}>Sucessor Identificado *</label>
              <select required className={INPUT_CLASS} value={planForm.successorId} onChange={(e) => setPlanForm({ ...planForm, successorId: e.target.value })}>
                <option value="">Selecione...</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.fullName} — {emp.cargo}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={LABEL_CLASS}>Prontidão do Sucessor *</label>
            <select className={INPUT_CLASS} value={planForm.readiness} onChange={(e) => setPlanForm({ ...planForm, readiness: e.target.value as ReadinessLevel })}>
              {(Object.keys(READINESS_BADGES) as ReadinessLevel[]).map((key) => (
                <option key={key} value={key}>{READINESS_BADGES[key].label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={LABEL_CLASS}>Análise de Gaps</label>
            <textarea rows={2} className={INPUT_CLASS} value={planForm.gapAnalysis} onChange={(e) => setPlanForm({ ...planForm, gapAnalysis: e.target.value })} />
          </div>

          <div>
            <label className={LABEL_CLASS}>Ações de Desenvolvimento (PDI)</label>
            <textarea rows={2} className={INPUT_CLASS} value={planForm.developmentActions} onChange={(e) => setPlanForm({ ...planForm, developmentActions: e.target.value })} />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button type="button" variant="outline" size="sm" onClick={() => setPlanModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving}>{saving ? 'Salvando...' : 'Cadastrar Plano'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
