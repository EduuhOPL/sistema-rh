import React, { useState } from 'react';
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
import { CandidateApplication, CandidateStage, EmploymentType, WorkModality } from '../types/rh';
import { NewJobFormData, useRecruitmentData } from './recruitment/useRecruitmentData';

const EMPTY_JOB_FORM: NewJobFormData = {
  title: '',
  department: '',
  employment_type: 'CLT',
  modality: 'HIBRIDO',
  location: '',
  salary_min: '',
  salary_max: '',
  description: '',
  requirements: '',
  openings_count: 1,
};

export const RecruitmentScreen: React.FC = () => {
  const { jobs, candidates, loading, createJob, updateCandidateStage } = useRecruitmentData();

  const [activeTab, setActiveTab] = useState<'KANBAN' | 'VAGAS'>('KANBAN');
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [jobForm, setJobForm] = useState<NewJobFormData>(EMPTY_JOB_FORM);
  const [isSavingJob, setIsSavingJob] = useState(false);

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

  const handleAdvanceCandidate = async (cand: CandidateApplication) => {
    const stageOrder: CandidateStage[] = ['INSCRITO', 'TRIAGEM_CV', 'ENTREVISTA_RH', 'TESTE_TECNICO', 'PROPOSTA', 'CONTRATADO'];
    const currentIndex = stageOrder.indexOf(cand.current_stage);
    if (currentIndex >= 0 && currentIndex < stageOrder.length - 1) {
      const nextStage = stageOrder[currentIndex + 1];
      await updateCandidateStage(cand.id, nextStage);
      showToast(`Candidato avançou para a etapa "${nextStage}"!`);
    }
  };

  const handleHireAndOnboard = async (cand: CandidateApplication) => {
    await updateCandidateStage(cand.id, 'CONTRATADO');
    showToast(`Candidato ${cand.candidate_name} contratado!`);
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingJob(true);
    try {
      await createJob(jobForm);
      setIsJobModalOpen(false);
      setJobForm(EMPTY_JOB_FORM);
      showToast('Vaga criada com sucesso!');
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível criar a vaga.');
    } finally {
      setIsSavingJob(false);
    }
  };

  const filteredCandidates = selectedJobId === 'all' ? candidates : candidates.filter((c) => c.job_id === selectedJobId);

  return (
    <div className="space-y-6 font-sans text-ink pb-12 max-w-7xl mx-auto">
      <PageHeader
        title="Recrutamento & Seleção (ATS Pipeline)"
        subtitle="Gestão de vagas abertas, triagem de candidatos e integração automática com o Onboarding admissional"
        actions={
          <Button variant="primary" size="md" onClick={() => setIsJobModalOpen(true)}>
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

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-3">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('KANBAN')}
            className={`text-xs font-bold transition-all border-b-2 pb-2.5 flex items-center gap-2 ${
              activeTab === 'KANBAN' ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Pipeline Kanban ({filteredCandidates.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('VAGAS')}
            className={`text-xs font-bold transition-all border-b-2 pb-2.5 flex items-center gap-2 ${
              activeTab === 'VAGAS' ? 'border-accent text-accent' : 'border-transparent text-ink-muted hover:text-ink'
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

      {loading ? (
        <p className="text-xs text-ink-muted text-center py-12">Carregando...</p>
      ) : (
        <>
          {activeTab === 'KANBAN' && (
            candidates.length === 0 ? (
              <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
                <p className="text-sm font-bold text-ink">Nenhum candidato cadastrado ainda.</p>
                <p className="text-xs text-ink-muted mt-1">Crie uma vaga com o botão "Criar Nova Vaga" e divulgue o link do portal do candidato.</p>
              </div>
            ) : (
              <div className="w-full overflow-x-auto pb-6">
                <div className="flex gap-4 min-w-[1380px] min-h-[560px] items-stretch">
                  {STAGES.map((stage) => {
                    const stageCandidates = filteredCandidates.filter((c) => c.current_stage === stage.id);
                    return (
                      <div key={stage.id} className="flex-1 min-w-[210px] bg-app-raised p-3.5 rounded-xl border border-line flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-line">
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${
                                stage.status === 'ok' ? 'bg-ok' : stage.status === 'warn' ? 'bg-warn' : stage.status === 'accent' ? 'bg-accent' : 'bg-ink-muted'
                              }`} />
                              <span className="text-xs font-bold text-ink">{stage.label}</span>
                            </div>
                            <span className="w-5 h-5 rounded-full bg-app-surface text-ink-muted text-[11px] font-bold tabular-nums flex items-center justify-center border border-line shadow-sm">
                              {stageCandidates.length}
                            </span>
                          </div>

                          <div className="space-y-3">
                            {stageCandidates.map((cand) => (
                              <div key={cand.id} className="bg-app-surface p-4 rounded-xl border border-line shadow-sm hover:border-line-strong transition-all space-y-2.5 text-xs">
                                <div className="flex justify-between items-start">
                                  <strong className="text-ink font-bold block">{cand.candidate_name}</strong>
                                  <div className="flex items-center gap-1 text-warn text-[11px] font-bold tabular-nums">
                                    <Star className="w-3.5 h-3.5 fill-warn text-warn" />
                                    <span>{cand.rating_score}</span>
                                  </div>
                                </div>

                                <div className="text-[11px] text-ink-muted font-medium line-clamp-1">{cand.job_title}</div>

                                {cand.salary_expectation && (
                                  <div className="text-[11px] text-ok tabular-nums font-bold">
                                    Pretensão: R$ {cand.salary_expectation.toLocaleString('pt-BR')}
                                  </div>
                                )}

                                {cand.notes && (
                                  <p className="text-[10px] text-ink-muted italic bg-app-raised p-2 rounded border border-line line-clamp-2">"{cand.notes}"</p>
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
                                      onClick={() => handleAdvanceCandidate(cand)}
                                      className="w-full py-1.5 px-2 bg-app-raised hover:bg-accent hover:text-accent-on text-ink rounded text-[10px] font-bold flex items-center justify-center gap-1.5 border border-line transition-colors"
                                    >
                                      <span>Avançar Etapa</span>
                                      <ArrowRight className="w-3 h-3" />
                                    </button>
                                  ) : (
                                    <Badge variant="success" size="sm" className="w-full justify-center text-[10px]">Contratado ✓</Badge>
                                  )}
                                </div>
                              </div>
                            ))}

                            {stageCandidates.length === 0 && (
                              <div className="text-center p-6 text-[11px] text-ink-faint border border-dashed border-line rounded-xl">Nenhum candidato nesta etapa</div>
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
            )
          )}

          {activeTab === 'VAGAS' && (
            jobs.length === 0 ? (
              <div className="p-8 bg-app-surface border border-dashed border-line rounded-xl text-center">
                <p className="text-sm font-bold text-ink">Nenhuma vaga aberta ainda.</p>
                <p className="text-xs text-ink-muted mt-1">Clique em "Criar Nova Vaga" para publicar a primeira.</p>
              </div>
            ) : (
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
            )
          )}
        </>
      )}

      {isJobModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-app-surface border border-line w-full max-w-lg rounded-lg p-6 shadow-lg space-y-4 text-ink max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-line">
              <h3 className="text-base font-bold text-ink">Criar Nova Vaga</h3>
              <button onClick={() => setIsJobModalOpen(false)} className="text-ink-faint hover:text-ink">✕</button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1">Título da Vaga *</label>
                <input
                  type="text" required value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Departamento *</label>
                  <input
                    type="text" required value={jobForm.department}
                    onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Local *</label>
                  <input
                    type="text" required value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Tipo de Contrato</label>
                  <select
                    value={jobForm.employment_type}
                    onChange={(e) => setJobForm({ ...jobForm, employment_type: e.target.value as EmploymentType })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="CLT">CLT</option>
                    <option value="PJ">PJ</option>
                    <option value="ESTAGIO">Estágio</option>
                    <option value="TEMPORARIO">Temporário</option>
                    <option value="JOVEM_APRENDIZ">Jovem Aprendiz</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Modalidade</label>
                  <select
                    value={jobForm.modality}
                    onChange={(e) => setJobForm({ ...jobForm, modality: e.target.value as WorkModality })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink focus:outline-none focus:border-accent"
                  >
                    <option value="PRESENCIAL">Presencial</option>
                    <option value="HIBRIDO">Híbrido</option>
                    <option value="REMOTO">Remoto</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Salário Mínimo</label>
                  <input
                    type="number" value={jobForm.salary_min}
                    onChange={(e) => setJobForm({ ...jobForm, salary_min: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-ink-muted mb-1">Salário Máximo</label>
                  <input
                    type="number" value={jobForm.salary_max}
                    onChange={(e) => setJobForm({ ...jobForm, salary_max: e.target.value })}
                    className="w-full bg-app-surface border border-line rounded px-3 py-2 text-xs text-ink font-mono focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1">Descrição *</label>
                <textarea
                  rows={2} required value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1">Requisitos *</label>
                <textarea
                  rows={2} required value={jobForm.requirements}
                  onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
                  className="w-full bg-app-surface border border-line rounded p-2.5 text-xs text-ink resize-none focus:outline-none focus:border-accent"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-line">
                <button type="button" onClick={() => setIsJobModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-ink-muted hover:bg-app-raised rounded-md">
                  Cancelar
                </button>
                <button type="submit" disabled={isSavingJob} className="px-4 py-2 rounded-md text-xs font-bold text-white bg-accent hover:bg-accent-hover shadow-xs transition-colors disabled:opacity-60">
                  {isSavingJob ? 'Salvando...' : 'Publicar Vaga'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecruitmentScreen;
