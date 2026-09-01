import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';

export interface PendingCandidate {
  id: string;
  fullName: string;
  cpf: string;
  birthDate: string | null;
  rgNumber: string | null;
  motherName: string | null;
  cargo: string;
  departamento: string;
  submissionDate: string;
}

async function fetchPendingCandidates(): Promise<PendingCandidate[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, cpf, birth_date, rg_number, mother_name, cargo, departamento, created_at')
    .eq('is_active', false)
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data ?? []).map((p: any) => ({
    id: p.id,
    fullName: p.full_name,
    cpf: p.cpf || 'Não informado',
    birthDate: p.birth_date,
    rgNumber: p.rg_number,
    motherName: p.mother_name,
    cargo: p.cargo,
    departamento: p.departamento,
    submissionDate: p.created_at,
  }));
}

export function useOnboardingValidationData() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<PendingCandidate[]>({
    queryKey: ['pending-admissions'],
    queryFn: fetchPendingCandidates,
  });

  const approveMutation = useMutation({
    mutationFn: async (candidateId: string) => {
      const { error } = await supabase.from('profiles').update({ is_active: true }).eq('id', candidateId);
      if (error) throw error;
    },
    onSuccess: (_data, candidateId) => {
      queryClient.setQueryData<PendingCandidate[]>(['pending-admissions'], (old) => (old ?? []).filter((c) => c.id !== candidateId));
    },
  });

  return {
    candidates: data ?? [],
    loading: isLoading,
    approveCandidate: approveMutation.mutateAsync,
  };
}
