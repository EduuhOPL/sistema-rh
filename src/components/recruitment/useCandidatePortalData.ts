import { useQuery, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { JobOpening } from '../../types/rh';

async function fetchOpenJobs(): Promise<JobOpening[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase.from('job_openings').select('*').eq('status', 'OPEN').order('created_at', { ascending: false });
  if (error) throw error;

  return (data ?? []).map((j: any) => ({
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
  }));
}

export interface ApplicationFormData {
  jobId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  linkedinUrl: string;
  salaryExpectation: string;
}

export interface TrackedApplication {
  jobTitle: string;
  stage: string;
  createdAt: string;
}

async function fetchCompanyName(companyId?: string): Promise<string> {
  if (!isSupabaseConfigured || !companyId) return 'Sua Empresa';
  const { data, error } = await supabase.from('companies').select('nome_fantasia').eq('id', companyId).single();
  if (error || !data) return 'Sua Empresa';
  return data.nome_fantasia;
}

export function useCandidatePortalData() {
  const { profile } = useAuth();

  const { data: jobs, isLoading } = useQuery<JobOpening[]>({ queryKey: ['open-jobs-portal'], queryFn: fetchOpenJobs });

  const { data: companyName } = useQuery<string>({
    queryKey: ['company-name-portal', profile?.id],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('company_id').eq('id', profile!.id).single();
      return fetchCompanyName(data?.company_id);
    },
    enabled: Boolean(profile?.id),
  });

  const submitApplicationMutation = useMutation({
    mutationFn: async (form: ApplicationFormData) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { error } = await supabase.from('candidate_applications').insert({
        company_id: profile.companyId,
        job_id: form.jobId,
        candidate_name: form.candidateName,
        candidate_email: form.candidateEmail,
        candidate_phone: form.candidatePhone || null,
        linkedin_url: form.linkedinUrl || null,
        salary_expectation: form.salaryExpectation ? Number(form.salaryExpectation) : null,
        current_stage: 'INSCRITO',
        rating_score: 0,
      });
      if (error) throw error;
    },
  });

  const trackApplication = async (email: string): Promise<TrackedApplication | null> => {
    if (!isSupabaseConfigured || !email.trim()) return null;

    const { data, error } = await supabase
      .from('candidate_applications')
      .select('current_stage, created_at, job_openings(title)')
      .eq('candidate_email', email.trim().toLowerCase())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      jobTitle: (data as any).job_openings?.title || 'Vaga',
      stage: data.current_stage,
      createdAt: data.created_at,
    };
  };

  return {
    jobs: jobs ?? [],
    loading: isLoading,
    companyName: companyName || 'Sua Empresa',
    submitApplication: submitApplicationMutation.mutateAsync,
    trackApplication,
  };
}
