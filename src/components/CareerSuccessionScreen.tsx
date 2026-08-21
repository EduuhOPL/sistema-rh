import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  TrendingUp,
  Target,
  Award,
  Users,
  GitBranch,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { CareerTrackLevel, Competency, SuccessionPlan, ReadinessLevel } from '../types/rh';

export const CareerSuccessionScreen: React.FC = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'TRILHAS' | 'COMPETENCIAS' | 'SUCESSAO'>('TRILHAS');

  // Trilhas de Carreira (Exemplo: Engenharia de Software)
  const careerLevels: CareerTrackLevel[] = [
    {
      id: 'lvl-1',
      track_name: 'Engenharia de Software',
      level_order: 1,
      role_title: 'Engenheiro de Software Júnior',
      salary_range_min: 4500,
      salary_range_max: 6500,
      description: 'Execução de tarefas sob supervisão, boas práticas de versionamento e testes básicos.',
      required_competencies: [
        { name: 'JavaScript / TypeScript', requiredLevel: 3 },
        { name: 'Git & CI/CD', requiredLevel: 2 },
        { name: 'Trabalho em Equipe', requiredLevel: 3 },
      ],
    },
    {
      id: 'lvl-2',
      track_name: 'Engenharia de Software',
      level_order: 2,
      role_title: 'Engenheiro de Software Pleno',
      salary_range_min: 7000,
      salary_range_max: 10500,
      description: 'Autonomia em projetos, refatoração, arquitetura de componentes e mentoria a juniores.',
      required_competencies: [
        { name: 'JavaScript / TypeScript', requiredLevel: 4 },
        { name: 'Arquitetura de Software', requiredLevel: 3 },
        { name: 'Resolução de Problemas', requiredLevel: 4 },
      ],
    },
    {
      id: 'lvl-3',
      track_name: 'Engenharia de Software',
      level_order: 3,
      role_title: 'Engenheiro de Software Sênior',
      salary_range_min: 11000,
      salary_range_max: 16000,
      description: 'Liderança técnica, tomada de decisão arquitetural, escalabilidade e governança de código.',
      required_competencies: [
        { name: 'Arquitetura de Software', requiredLevel: 5 },
        { name: 'Comunicação Estratégica', requiredLevel: 4 },
        { name: 'Mentoria & Liderança', requiredLevel: 4 },
      ],
    },
    {
      id: 'lvl-4',
      track_name: 'Engenharia de Software',
      level_order: 4,
      role_title: 'Staff Engineer / Tech Lead',
      salary_range_min: 17000,
      salary_range_max: 24000,
      description: 'Impacto cross-times, visão de longo prazo de tecnologia e alinhamento com metas de negócio.',
      required_competencies: [
        { name: 'Visão Estratégica de Tecnologia', requiredLevel: 5 },
        { name: 'Liderança de Engenharia', requiredLevel: 5 },
        { name: 'Inovação & Eficiência', requiredLevel: 5 },
      ],
    },
  ];

  // Matriz de Sucessão Corporativa
  const successionPlans: SuccessionPlan[] = [
    {
      id: 'succ-1',
      key_role_title: 'Diretoria de Recursos Humanos',
      current_incumbent_name: 'Mariana Oliveira',
      successor_id: 'b2222222-2222-2222-2222-222222222222',
      successor_name: 'Carlos Eduardo Silva',
      successor_cargo: 'Gerente de Engenharia / Liderança',
      readiness: '1_A_2_ANOS',
      gap_analysis: 'Forte liderança técnica, necessita aprofundamento em governança jurídica e remuneração executiva.',
      development_actions: 'PDI focado em MBA de Gestão Estratégica e mentoria com o conselho.',
    },
    {
      id: 'succ-2',
      key_role_title: 'Gerência de Engenharia de Software',
      current_incumbent_name: 'Carlos Eduardo Silva',
      successor_id: 'c3333333-3333-3333-3333-333333333333',
      successor_name: 'Eduardo Souza',
      successor_cargo: 'Engenheiro de Software Sênior',
      readiness: 'PRONTO_AGORA',
      gap_analysis: 'Alta senioridade técnica, respeitado pelo time, excelente resolução de conflitos.',
      development_actions: 'Início de transição com acompanhamento direto em reuniões de planejamento orçamentário.',
    },
    {
      id: 'succ-3',
      key_role_title: 'Liderança de Design & Produto',
      current_incumbent_name: 'Carlos Eduardo Silva',
      successor_id: 'c4444444-4444-4444-4444-444444444444',
      successor_name: 'Beatriz Lima',
      successor_cargo: 'UX/UI Designer',
      readiness: '1_A_2_ANOS',
      gap_analysis: 'Visão de produto impecável, desenvolvendo habilidades de gestão de pessoas e métricas de negócios.',
      development_actions: 'Participação em trilhas de liderança do LMS e condução de squads transversais.',
    },
  ];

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

      {/* Aba 1: Trilhas de Carreira */}
      {activeTab === 'TRILHAS' && (
        <div className="space-y-4">
          <div className="bg-blue-50/60 border border-blue-200 p-4 rounded text-xs text-blue-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span>Trilha Selecionada: <strong>Engenharia de Software (Carreira em Y)</strong></span>
            </div>
            <span className="font-semibold text-[11px] text-accent">4 Níveis Definidos</span>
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
      )}

      {/* Aba 2: Matriz de Sucessão */}
      {activeTab === 'SUCESSAO' && (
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
