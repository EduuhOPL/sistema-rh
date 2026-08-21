import React, { useState } from 'react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  Briefcase,
  Search,
  MapPin,
  Clock,
  DollarSign,
  Send,
  CheckCircle2,
  User,
  Mail,
  Phone,
  FileText,
  Building2,
  Sparkles,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { JobOpening } from '../types/rh';

export const CandidatePortalScreen: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const [applyingJob, setApplyingJob] = useState<JobOpening | null>(null);
  const [applicationSuccess, setApplicationSuccess] = useState<boolean>(false);
  const [candidateEmailTracking, setCandidateEmailTracking] = useState<string>('');
  const [trackedStatus, setTrackedStatus] = useState<any | null>(null);

  const openJobs: JobOpening[] = [
    {
      id: 'job-1',
      title: 'Engenheiro de Software Full Stack',
      department: 'Tecnologia',
      employment_type: 'CLT',
      modality: 'HIBRIDO',
      location: 'São Paulo, SP',
      salary_min: 10000,
      salary_max: 14000,
      description: 'Participe da evolução de plataformas escaláveis de RH, utilizando React, TypeScript, Node.js e Supabase.',
      requirements: 'Experiência sólida com React, bancos relacionais e testes automatizados.',
      benefits_summary: 'VR/VA flexível, Plano de Saúde Nacional, Gympass e auxílio home office.',
      openings_count: 2,
      status: 'OPEN',
      created_at: '2026-08-01',
    },
    {
      id: 'job-2',
      title: 'Product Designer (UX/UI)',
      department: 'Design',
      employment_type: 'CLT',
      modality: 'REMOTO',
      location: 'Remoto (Brasil)',
      salary_min: 7500,
      salary_max: 9500,
      description: 'Liderar o design de ponta a ponta dos novos módulos de autoatendimento e mobile.',
      requirements: 'Figma, Design System e pesquisas de usabilidade.',
      benefits_summary: 'VR/VA, Plano de Saúde, Day-off de aniversário e subsídio educacional.',
      openings_count: 1,
      status: 'OPEN',
      created_at: '2026-08-05',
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
      description: 'Gestão de folha de pagamento, ponto eletrônico e integração com eSocial.',
      requirements: 'Domínio de legislação CLT e sistemas de gestão de folha.',
      benefits_summary: 'VT, VR/VA, Plano Odonto e Seguro de Vida.',
      openings_count: 1,
      status: 'OPEN',
      created_at: '2026-08-10',
    },
  ];

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setApplicationSuccess(true);
    setTimeout(() => {
      setApplicationSuccess(false);
      setApplyingJob(null);
    }, 3500);
  };

  const handleTrackApplication = () => {
    if (candidateEmailTracking.toLowerCase().includes('mariana')) {
      setTrackedStatus({
        job: 'Engenheiro de Software Full Stack',
        stage: 'Triagem de Currículo',
        statusColor: 'text-blue-600 bg-blue-50 border-blue-200',
        lastUpdate: '20/08/2026',
        nextStep: 'Aguardando avaliação da equipe de recrutamento.',
      });
    } else {
      setTrackedStatus({
        job: 'Product Designer (UX/UI)',
        stage: 'Entrevista com RH Agendada',
        statusColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
        lastUpdate: '21/08/2026',
        nextStep: 'Entrevista agendada para 25/08 às 14:00 via Google Meet.',
      });
    }
  };

  const filteredJobs = openJobs.filter((j) => {
    const matchesSearch = j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          j.requirements.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = selectedDept === 'ALL' || j.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="space-y-8 font-sans text-slate-800 max-w-6xl mx-auto">
      {/* Banner de Carreiras */}
      <div className="bg-gradient-to-r from-slate-900 via-nav-active to-slate-900 text-white p-8 rounded-xl shadow-lg relative overflow-hidden">
        <div className="max-w-2xl space-y-3 relative z-10">
          <Badge variant="outline" className="text-white border-white/30 bg-white/10 text-xs">
            Portal de Carreiras • TechCorp
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Construa o futuro da tecnologia conosco
          </h1>
          <p className="text-sm text-slate-300">
            Descubra oportunidades abertas, candidate-se em menos de 2 minutos e acompanhe todas as etapas do seu processo seletivo.
          </p>
        </div>
      </div>

      {/* Rastreamento de Candidatura */}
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

        {trackedStatus && (
          <div className="bg-slate-50 p-4 rounded border border-slate-200 mt-3 space-y-2 text-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] text-slate-400 font-bold uppercase">Vaga</span>
                <p className="font-bold text-slate-900">{trackedStatus.job}</p>
              </div>
              <span className={`px-2.5 py-1 rounded text-xs font-bold border ${trackedStatus.statusColor}`}>
                {trackedStatus.stage}
              </span>
            </div>
            <p className="text-slate-600 pt-1">
              <strong>Próximo Passo:</strong> {trackedStatus.nextStep}
            </p>
            <span className="text-[10px] text-slate-400 block font-mono">Última atualização: {trackedStatus.lastUpdate}</span>
          </div>
        )}
      </div>

      {/* Busca e Filtros de Vagas */}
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

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs text-slate-500 font-medium">Departamento:</span>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="bg-white border border-slate-300 rounded px-3 py-1.5 text-xs text-slate-700 font-medium"
            >
              <option value="ALL">Todos os Departamentos</option>
              <option value="Tecnologia">Tecnologia</option>
              <option value="Design">Design</option>
              <option value="Recursos Humanos">Recursos Humanos</option>
            </select>
          </div>
        </div>

        {/* Lista de Vagas */}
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
      </div>

      {/* Modal de Candidatura */}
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
                  Enviamos um e-mail de confirmação. Você pode acompanhar o status desta oportunidade a qualquer momento neste portal.
                </p>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo *</label>
                  <input required type="text" placeholder="Ex: Gabriel Almeida" className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">E-mail *</label>
                    <input required type="email" placeholder="nome@email.com" className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Telefone / WhatsApp *</label>
                    <input required type="tel" placeholder="(11) 98888-7777" className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Perfil do LinkedIn / GitHub</label>
                  <input type="url" placeholder="https://linkedin.com/in/seu-perfil" className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pretensão Salarial (R$)</label>
                  <input type="number" placeholder="Ex: 11000" className="w-full border border-slate-300 rounded p-2.5 text-xs focus:outline-none focus:border-accent" />
                </div>

                <div className="border-t border-slate-200 pt-4 flex justify-end gap-2">
                  <Button variant="secondary" size="sm" type="button" onClick={() => setApplyingJob(null)}>
                    Cancelar
                  </Button>
                  <Button variant="primary" size="sm" type="submit">
                    Enviar Candidatura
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
