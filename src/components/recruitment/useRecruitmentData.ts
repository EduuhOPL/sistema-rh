import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { CandidateApplication, CandidateStage, EmploymentType, JobOpening, WorkModality } from '../../types/rh';

async function fetchJobs(): Promise<JobOpening[]> {
  if (!isSupabaseConfigured) return [];

  const { data: jobs, error } = await supabase
    .from('job_openings')
    .select('*')
    .eq('status', 'OPEN')
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (!jobs || jobs.length === 0) return [];

  const { data: applications, error: appsError } = await supabase
    .from('candidate_applications')
    .select('job_id')
    .in('job_id', jobs.map((j: any) => j.id));
  if (appsError) throw appsError;

  const countByJob = new Map<string, number>();
  (applications ?? []).forEach((a: any) => {
    countByJob.set(a.job_id, (countByJob.get(a.job_id) || 0) + 1);
  });

  return jobs.map((j: any) => ({
    id: j.id,
    title: j.title,
    department: j.department,
    employment_type: j.employment_type,
    modality: j.modality,
    location: j.location,
    salary_min: j.salary_min ?? undefined,
    salary_max: j.salary_max ?? undefined,
    description: j.description,
    requirements: j.requirements,
    benefits_summary: j.benefits_summary ?? undefined,
    openings_count: j.openings_count,
    status: j.status,
    created_at: j.created_at,
    applicants_count: countByJob.get(j.id) || 0,
  }));
}

async function fetchCandidates(): Promise<CandidateApplication[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('candidate_applications')
    .select('*, job_openings(title)')
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data ?? []).map((c: any) => ({
    id: c.id,
    job_id: c.job_id,
    job_title: c.job_openings?.title || 'Vaga removida',
    candidate_name: c.candidate_name,
    candidate_email: c.candidate_email,
    candidate_phone: c.candidate_phone ?? undefined,
    linkedin_url: c.linkedin_url ?? undefined,
    resume_url: c.resume_url ?? undefined,
    current_stage: c.current_stage,
    rating_score: c.rating_score,
    salary_expectation: c.salary_expectation ?? undefined,
    notes: c.notes ?? undefined,
    interview_scheduled_at: c.interview_scheduled_at ?? undefined,
    created_at: c.created_at,
  }));
}

export interface NewJobFormData {
  title: string;
  department: string;
  employment_type: EmploymentType;
  modality: WorkModality;
  location: string;
  salary_min: string;
  salary_max: string;
  description: string;
  requirements: string;
  openings_count: number;
}

export function useRecruitmentData() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const jobsQuery = useQuery<JobOpening[]>({ queryKey: ['job_openings'], queryFn: fetchJobs });
  const candidatesQuery = useQuery<CandidateApplication[]>({ queryKey: ['candidate_applications'], queryFn: fetchCandidates });

  const createJobMutation = useMutation({
    mutationFn: async (form: NewJobFormData) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { error } = await supabase.from('job_openings').insert({
        company_id: profile.companyId,
        title: form.title,
        department: form.department,
        employment_type: form.employment_type,
        modality: form.modality,
        location: form.location,
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
        description: form.description,
        requirements: form.requirements,
        openings_count: form.openings_count,
        status: 'OPEN',
        created_by: profile?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['job_openings'] }),
  });

  const updateStageMutation = useMutation({
    mutationFn: async ({ candidateId, stage }: { candidateId: string; stage: CandidateStage }) => {
      const { error } = await supabase.from('candidate_applications').update({ current_stage: stage }).eq('id', candidateId);
      if (error) throw error;
    },
    onSuccess: (_data, { candidateId, stage }) => {
      queryClient.setQueryData<CandidateApplication[]>(['candidate_applications'], (old) =>
        (old ?? []).map((c) => (c.id === candidateId ? { ...c, current_stage: stage } : c))
      );
    },
  });

  return {
    jobs: jobsQuery.data ?? [],
    candidates: candidatesQuery.data ?? [],
    loading: jobsQuery.isLoading || candidatesQuery.isLoading,
    createJob: createJobMutation.mutateAsync,
    updateCandidateStage: (candidateId: string, stage: CandidateStage) => updateStageMutation.mutateAsync({ candidateId, stage }),
  };
}
