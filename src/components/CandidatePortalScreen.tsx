import React, { useState } from 'react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Briefcase, Search, MapPin, DollarSign, CheckCircle2, Sparkles } from 'lucide-react';
import { JobOpening } from '../types/rh';
import { ApplicationFormData, TrackedApplication, useCandidatePortalData } from './recruitment/useCandidatePortalData';

const STAGE_LABELS: Record<string, string> = {
  INSCRITO: 'Inscrito',
  TRIAGEM_CV: 'Triagem de Currículo',
  ENTREVISTA_RH: 'Entrevista com RH',
  TESTE_TECNICO: 'Teste Técnico',
  ENTREVISTA_GESTOR: 'Entrevista com Gestor',
  PROPOSTA: 'Proposta Enviada',
  CONTRATADO: 'Contratado',
  DESQUALIFICADO: 'Processo Encerrado',
};

const EMPTY_FORM: Omit<ApplicationFormData, 'jobId'> = {
  candidateName: '',
  candidateEmail: '',
  candidatePhone: '',
  linkedinUrl: '',
  salaryExpectation: '',
};

export const CandidatePortalScreen: React.FC = () => {
  const { jobs, loading, companyName, submitApplication, trackApplication } = useCandidatePortalData();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [applyingJob, setApplyingJob] = useState<JobOpening | null>(null);
  const [applicationSuccess, setApplicationSuccess] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const [candidateEmailTracking, setCandidateEmailTracking] = useState<string>('');
  const [trackedStatus, setTrackedStatus] = useState<TrackedApplication | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    setIsSubmitting(true);
    try {
      await submitApplication({ jobId: applyingJob.id, ...form });
      setApplicationSuccess(true);
      setTimeout(() => {
        setApplicationSuccess(false);
        setApplyingJob(null);
        setForm(EMPTY_FORM);
      }, 3500);
    } catch (err) {
      console.error('Erro ao enviar candidatura:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTrackApplication = async () => {
    setTrackingError(null);
    setTrackedStatus(null);
    try {
      const result = await trackApplication(candidateEmailTracking);
      if (!result) {
        setTrackingError('Nenhuma candidatura encontrada para este e-mail.');
        return;
      }
      setTrackedStatus(result);
    } catch (err) {
      setTrackingError('Não foi possível consultar o status agora.');
    }
  };

  const filteredJobs = jobs.filter(
    (j) =>
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) || j.requirements.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 font-sans text-slate-800 max-w-6xl mx-auto">
      <div className="bg-gradient-to-r from-slate-900 via-nav-active to-slate-900 text-white p-8 rounded-xl shadow-lg relative overflow-hidden">
        <div className="max-w-2xl space-y-3 relative z-10">
          <Badge variant="outline" className="text-white border-white/30 bg-white/10 text-xs">
            Portal de Carreiras • {companyName}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Construa o futuro conosco</h1>
          <p className="text-sm text-slate-300">
            Descubra oportunidades abertas, candidate-se em menos de 2 minutos e acompanhe todas as etapas do seu processo seletivo.
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-accent" />
          <h2 className="text-sm font-bold text-slate-800">Já se candidatou? Acompanhe o Status do seu Processo</h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            placeholder="Digite o e-mail cadastrado na candidatura..."
            value={candidateEmailTracking}
            onChange={(e) => setCandidateEmailTracking(e.target.value)}
            className="flex-1 border border-slate-300 rounded px-3.5 py-2 text-xs focus:outline-none focus:border-accent"
          />
          <Button variant="primary" size="sm" onClick={handleTrackApplication}>
            Consultar Status
          </Button>
        </div>

        {trackingError && <p className="text-xs text-crit">{trackingError}</p>}

        {trackedStatus && (
          <div className="bg-slate-50 p-4 rounded border border-slate-200 mt-3 space-y-2 text-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] text-slate-400 font-bold uppercase">Vaga</span>
                <p className="font-bold text-slate-900">{trackedStatus.jobTitle}</p>
              </div>
              <span className="px-2.5 py-1 rounded text-xs font-bold border text-blue-600 bg-blue-50 border-blue-200">
                {STAGE_LABELS[trackedStatus.stage] || trackedStatus.stage}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block font-mono">
              Última atualização: {new Date(trackedStatus.createdAt).toLocaleDateString('pt-BR')}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar vagas por cargo ou habilidade..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 text-center py-8">Carregando vagas...</p>
        ) : filteredJobs.length === 0 ? (
          <div className="p-8 bg-white border border-dashed border-slate-200 rounded-xl text-center">
            <p className="text-sm font-bold text-slate-800">Nenhuma vaga aberta no momento.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredJobs.map((job) => (
              <Card key={job.id} className="p-6 bg-white border-slate-200 hover:shadow-md transition-shadow space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Badge variant="outline" className="text-[10px] mb-1.5">{job.department}</Badge>
                    <h3 className="text-base font-bold text-slate-900">{job.title}</h3>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => setApplyingJob(job)}>
                    Candidatar-se Agora
                  </Button>
                </div>

                <div className="flex flex-wrap gap-4 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {job.location} ({job.modality})
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400" /> {job.employment_type}
                  </span>
                  {job.salary_min && (
                    <span className="flex items-center gap-1 text-emerald-600 font-mono font-bold">
                      <DollarSign className="w-3.5 h-3.5" /> R$ {job.salary_min.toLocaleString('pt-BR')} - {job.salary_max?.toLocaleString('pt-BR')}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600">{job.description}</p>

                {job.benefits_summary && (
                  <div className="bg-slate-50 p-2.5 rounded text-xs text-slate-500 border border-slate-100">
                    <strong className="text-slate-700">Benefícios:</strong> {job.benefits_summary}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>

      {applyingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-fade-in backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden border border-slate-200">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">Candidatura Rápida</span>
                <h3 className="font-bold text-sm text-white">{applyingJob.title}</h3>
              </div>
              <button onClick={() => setApplyingJob(null)} className="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            {applicationSuccess ? (
              <div className="p-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-base text-slate-900">Candidatura Enviada com Sucesso!</h4>
                <p className="text-xs text-slate-500">
                  Você pode acompanhar o status desta oportunidade a qualquer momento neste portal.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo *</label>
                  <input
                    required type="text" placeholder="Ex: Gabriel Almeida"
                    value={form.candidateName}
                    onChange={(e) => setForm({ ...form, candidateName: e.target.value })}
                    className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">E-mail *</label>
                    <input
                      required type="email" placeholder="nome@email.com"
                      value={form.candidateEmail}
                      onChange={(e) => setForm({ ...form, candidateEmail: e.target.value })}
                      className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Telefone / WhatsApp *</label>
                    <input
                      required type="tel" placeholder="(11) 98888-7777"
                      value={form.candidatePhone}
                      onChange={(e) => setForm({ ...form, candidatePhone: e.target.value })}
                      className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Perfil do LinkedIn / GitHub</label>
                  <input
                    type="url" placeholder="https://linkedin.com/in/seu-perfil"
                    value={form.linkedinUrl}
                    onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                    className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pretensão Salarial (R$)</label>
                  <input
                    type="number" placeholder="Ex: 11000"
                    value={form.salaryExpectation}
                    onChange={(e) => setForm({ ...form, salaryExpectation: e.target.value })}
                    className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent"
                  />
                </div>

                <div className="border-t border-slate-200 pt-4 flex justify-end gap-2">
                  <Button variant="outline" size="sm" type="button" onClick={() => setApplyingJob(null)}>
                    Cancelar
                  </Button>
                  <Button variant="primary" size="sm" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Enviando...' : 'Enviar Candidatura'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CandidatePortalScreen;
