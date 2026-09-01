import React, { useState } from 'react';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { TrendingUp, Users, GitBranch, Sparkles } from 'lucide-react';
import { ReadinessLevel } from '../types/rh';
import { useCareerSuccessionData } from './career/useCareerSuccessionData';

export const CareerSuccessionScreen: React.FC = () => {
  const { careerLevels, successionPlans, loading } = useCareerSuccessionData();
  const [activeTab, setActiveTab] = useState<'TRILHAS' | 'SUCESSAO'>('TRILHAS');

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
      </div>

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
    </div>
  );
};
