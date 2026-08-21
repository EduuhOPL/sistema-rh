import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Card, Button, Badge } from './ui';
import {
  Users,
  Briefcase,
  Plus,
  Star,
  CheckCircle2,
  UserPlus,
  ArrowRight,
} from 'lucide-react';
import { JobOpening, CandidateApplication, CandidateStage } from '../types/rh';

export const RecruitmentScreen: React.FC = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'KANBAN' | 'VAGAS'>('KANBAN');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Vagas Abertas
  const [jobs, setJobs] = useState<JobOpening[]>([
    {
      id: 'job-1',
      title: 'Engenheiro de Software Full Stack',
      department: 'Tecnologia da Informação',
      employment_type: 'CLT',
      modality: 'HIBRIDO',
      location: 'São Paulo, SP',
      salary_min: 10000,
      salary_max: 14000,
      description: 'Responsável pelo desenvolvimento de novas funcionalidades em React e Node.js.',
      requirements: 'Experiência com React, TypeScript, Node.js e bancos relacionais.',
      openings_count: 2,
      status: 'OPEN',
      created_at: '2026-08-01',
      applicants_count: 14,
    },
    {
      id: 'job-2',
      title: 'Product Designer (UX/UI)',
      department: 'Produto & Design',
      employment_type: 'CLT',
      modality: 'REMOTO',
      location: 'Brasil',
      salary_min: 7500,
      salary_max: 9500,
      description: 'Conduzir discovery de produto, wireframing e protótipos de alta fidelidade.',
      requirements: 'Domínio de Figma, Design System e pesquisas qualitativas com usuários.',
      openings_count: 1,
      status: 'OPEN',
      created_at: '2026-08-05',
      applicants_count: 8,
    },
    {
      id: 'job-3',
      title: 'Analista de Departamento Pessoal Pleno',
      department: 'Recursos Humanos',
      employment_type: 'CLT',
      modality: 'PRESENCIAL',
      location: 'São Paulo, SP',
      salary_min: 4500,
      salary_max: 6000,
      description: 'Rotinas de folha de pagamento, controle de ponto e benefícios.',
      requirements: 'Conhecimento da legislação CLT, eSocial e sistemas de RH.',
      openings_count: 1,
      status: 'OPEN',
      created_at: '2026-08-10',
      applicants_count: 19,
    },
  ]);

  // Candidatos no Pipeline
  const [candidates, setCandidates] = useState<CandidateApplication[]>([
    {
      id: 'cand-1',
      job_id: 'job-1',
      job_title: 'Engenheiro de Software Full Stack',
      candidate_name: 'Gabriel Almeida',
      candidate_email: 'gabriel.almeida@email.com',
      candidate_phone: '(11) 98765-4321',
      linkedin_url: 'https://linkedin.com/in/gabrielalmeida',
      current_stage: 'INSCRITO',
      rating_score: 4.5,
      salary_expectation: 11500,
      notes: 'Ótimo portfólio no GitHub com projetos em React/Node.',
      created_at: '2026-08-15',
    },
    {
      id: 'cand-2',
      job_id: 'job-1',
      job_title: 'Engenheiro de Software Full Stack',
      candidate_name: 'Juliana Costa',
      candidate_email: 'juliana.costa@email.com',
      candidate_phone: '(11) 97654-3210',
      current_stage: 'TRIAGEM_CV',
      rating_score: 4.8,
      salary_expectation: 12000,
      notes: 'Experiência sólida com arquitetura serverless e Supabase.',
      created_at: '2026-08-12',
    },
    {
      id: 'cand-3',
      job_id: 'job-1',
      job_title: 'Engenheiro de Software Full Stack',
      candidate_name: 'Felipe Santos',
      candidate_email: 'felipe.santos@email.com',
      candidate_phone: '(11) 96543-2109',
      current_stage: 'TESTE_TECNICO',
      rating_score: 4.2,
      salary_expectation: 10500,
      notes: 'Teste prático entregue com 95% de cobertura de testes.',
      created_at: '2026-08-10',
    },
    {
      id: 'cand-4',
      job_id: 'job-2',
      job_title: 'Product Designer (UX/UI)',
      candidate_name: 'Mariana Duarte',
      candidate_email: 'mariana.duarte@email.com',
      candidate_phone: '(21) 98123-4567',
      current_stage: 'ENTREVISTA_RH',
      rating_score: 4.7,
      salary_expectation: 8500,
      notes: 'Excelente comunicação e facilitação em workshops de ideação.',
      created_at: '2026-08-14',
    },
    {
      id: 'cand-5',
      job_id: 'job-3',
      job_title: 'Analista de Departamento Pessoal Pleno',
      candidate_name: 'Renata Moreira',
      candidate_email: 'renata.moreira@email.com',
      candidate_phone: '(31) 99876-5432',
      current_stage: 'PROPOSTA',
      rating_score: 4.9,
      salary_expectation: 5500,
      notes: 'Proposta formal enviada com remuneração de R$ 5.800.',
      created_at: '2026-08-08',
    },
  ]);

  const STAGES: { id: CandidateStage; label: string; status: 'neutral' | 'accent' | 'warn' | 'ok' }[] = [
    { id: 'INSCRITO', label: 'Inscritos', status: 'neutral' },
    { id: 'TRIAGEM_CV', label: 'Triagem CV', status: 'accent' },
    { id: 'ENTREVISTA_RH', label: 'Entrevista RH', status: 'warn' },
    { id: 'TESTE_TECNICO', label: 'Teste Técnico', status: 'accent' },
    { id: 'PROPOSTA', label: 'Proposta', status: 'warn' },
    { id: 'CONTRATADO', label: 'Contratado', status: 'ok' },
  ];

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const handleAdvanceCandidate = (candId: string, currentStage: CandidateStage) => {
    const stageOrder: CandidateStage[] = ['INSCRITO', 'TRIAGEM_CV', 'ENTREVISTA_RH', 'TESTE_TECNICO', 'PROPOSTA', 'CONTRATADO'];
    const currentIndex = stageOrder.indexOf(currentStage);
    if (currentIndex >= 0 && currentIndex < stageOrder.length - 1) {
      const nextStage = stageOrder[currentIndex + 1];
      setCandidates((prev) =>
        prev.map((c) => (c.id === candId ? { ...c, current_stage: nextStage } : c))
      );
      showToast(`Candidato avançou para a etapa "${nextStage}"!`);
    }
  };

  const handleHireAndOnboard = (cand: CandidateApplication) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === cand.id ? { ...c, current_stage: 'CONTRATADO' } : c))
    );
    showToast(`Candidato ${cand.candidate_name} contratado! Dados integrados ao Onboarding.`);
  };

  const filteredCandidates = selectedJobId === 'all'
    ? candidates
    : candidates.filter((c) => c.job_id === selectedJobId);

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      {/* Header */}
      <PageHeader
        title="Recrutamento & Seleção (ATS Pipeline)"
        subtitle="Gestão de vagas abertas, triagem de candidatos e integração automática com o Onboarding admissional"
        actions={
          <Button variant="primary" size="md" onClick={() => alert('Modal de criação de vaga')}>
            <Plus className="w-4 h-4 mr-1.5" />
            Criar Nova Vaga
          </Button>
        }
      />

      {toastMessage && (
        <div className="bg-ok-soft border border-ok/20 text-ok p-4 rounded-xl text-xs flex items-center gap-2 animate-fadeIn shadow-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Tabs e Filtro por Vaga */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('KANBAN')}
            className={`text-xs font-bold transition-all border-b-2 pb-2.5 flex items-center gap-2 ${
              activeTab === 'KANBAN'
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Pipeline Kanban ({filteredCandidates.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('VAGAS')}
            className={`text-xs font-bold transition-all border-b-2 pb-2.5 flex items-center gap-2 ${
              activeTab === 'VAGAS'
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Vagas Abertas ({jobs.length})</span>
          </button>
        </div>

        {activeTab === 'KANBAN' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-ink-muted font-medium">Filtrar por Vaga:</span>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="bg-app-surface border border-line rounded px-3 py-1.5 text-xs text-ink font-medium focus:outline-none focus:border-accent"
            >
              <option value="all">Todas as Vagas ({candidates.length} candidatos)</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Aba 1: Kanban Pipeline com Container Scrollável Horizontalmente */}
      {activeTab === 'KANBAN' && (
        <div className="w-full overflow-x-auto pb-6">
          <div className="flex gap-4 min-w-[1380px] min-h-[560px] items-stretch">
            {STAGES.map((stage) => {
              const stageCandidates = filteredCandidates.filter((c) => c.current_stage === stage.id);
              return (
                <div
                  key={stage.id}
                  className="flex-1 min-w-[210px] bg-app-raised p-3.5 rounded-xl border border-line flex flex-col justify-between"
                >
                  <div>
                    {/* Cabeçalho da Coluna Kanban */}
                    <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-line">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${
                          stage.status === 'ok' ? 'bg-ok' :
                          stage.status === 'warn' ? 'bg-warn' :
                          stage.status === 'accent' ? 'bg-accent' : 'bg-ink-muted'
                        }`} />
                        <span className="text-xs font-bold text-ink">{stage.label}</span>
                      </div>
                      <span className="w-5 h-5 rounded-full bg-app-surface text-ink-muted text-[11px] font-bold tabular-nums flex items-center justify-center border border-line shadow-sm">
                        {stageCandidates.length}
                      </span>
                    </div>

                    {/* Cards de Candidatos */}
                    <div className="space-y-3">
                      {stageCandidates.map((cand) => (
                        <div
                          key={cand.id}
                          className="bg-app-surface p-4 rounded-xl border border-line shadow-sm hover:border-line-strong transition-all space-y-2.5 text-xs"
                        >
                          <div className="flex justify-between items-start">
                            <strong className="text-ink font-bold block">{cand.candidate_name}</strong>
                            <div className="flex items-center gap-1 text-warn text-[11px] font-bold tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-warn text-warn" />
                              <span>{cand.rating_score}</span>
                            </div>
                          </div>

                          <div className="text-[11px] text-ink-muted font-medium line-clamp-1">
                            {cand.job_title}
                          </div>

                          {cand.salary_expectation && (
                            <div className="text-[11px] text-ok tabular-nums font-bold">
                              Pretensão: R$ {cand.salary_expectation.toLocaleString('pt-BR')}
                            </div>
                          )}

                          {cand.notes && (
                            <p className="text-[10px] text-ink-muted italic bg-app-raised p-2 rounded border border-line line-clamp-2">
                              "{cand.notes}"
                            </p>
                          )}

                          <div className="pt-2 border-t border-line flex items-center justify-between">
                            {stage.id === 'PROPOSTA' ? (
                              <button
                                onClick={() => handleHireAndOnboard(cand)}
                                className="w-full py-2 px-2.5 bg-ok text-white rounded text-[10px] font-bold flex items-center justify-center gap-1.5 shadow-sm hover:opacity-90 transition-all"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Contratar & Onboarding
                              </button>
                            ) : stage.id !== 'CONTRATADO' ? (
                              <button
                                onClick={() => handleAdvanceCandidate(cand.id, cand.current_stage)}
                                className="w-full py-1.5 px-2 bg-app-raised hover:bg-accent hover:text-accent-on text-ink rounded text-[10px] font-bold flex items-center justify-center gap-1.5 border border-line transition-colors"
                              >
                                <span>Avançar Etapa</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : (
                              <Badge variant="success" size="sm" className="w-full justify-center text-[10px]">
                                Contratado ✓
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}

                      {stageCandidates.length === 0 && (
                        <div className="text-center p-6 text-[11px] text-ink-faint border border-dashed border-line rounded-xl">
                          Nenhum candidato nesta etapa
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 text-[10px] text-ink-faint text-center font-mono tabular-nums">
                    {stageCandidates.length} {stageCandidates.length === 1 ? 'candidato' : 'candidatos'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Aba 2: Lista de Vagas */}
      {activeTab === 'VAGAS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {jobs.map((job) => (
            <Card key={job.id} className="p-5 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <Badge variant="neutral" size="sm" className="mb-2">{job.department}</Badge>
                  <h3 className="font-bold text-sm text-ink">{job.title}</h3>
                  <p className="text-xs text-ink-muted mt-0.5">{job.location} • {job.modality}</p>
                </div>
                <Badge variant="success" size="sm">Aberta</Badge>
              </div>

              <p className="text-xs text-ink-muted line-clamp-2">{job.description}</p>

              <div className="bg-app-raised p-3 rounded-xl border border-line flex justify-between items-center text-xs">
                <div>
                  <span className="text-[10px] text-ink-faint block">Faixa Salarial</span>
                  <strong className="font-mono tabular-nums text-ink">
                    R$ {job.salary_min?.toLocaleString('pt-BR')} - {job.salary_max?.toLocaleString('pt-BR')}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-ink-faint block">Candidaturas</span>
                  <strong className="text-accent font-bold text-right block tabular-nums">{job.applicants_count} inscritos</strong>
                </div>
              </div>

              <div className="pt-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setSelectedJobId(job.id);
                    setActiveTab('KANBAN');
                  }}
                >
                  Ver Candidatos
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default RecruitmentScreen;
