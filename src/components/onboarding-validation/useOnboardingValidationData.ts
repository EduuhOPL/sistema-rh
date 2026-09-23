import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { getHrDocumentSignedUrl } from '../../lib/storage/hrDocuments';

export interface PendingCandidate {
  id: string;
  fullName: string;
  email: string;
  cpf: string;
  birthDate: string | null;
  rgNumber: string | null;
  motherName: string | null;
  cargo: string;
  departamento: string;
  submissionDate: string;
  documentPath: string | null;
}

async function fetchPendingCandidates(): Promise<PendingCandidate[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('profiles_detail')
    .select('id, full_name, email, cpf, birth_date, rg_number, mother_name, cargo, departamento, created_at')
    .eq('is_active', false)
    .order('created_at', { ascending: false });
  if (error) throw error;

  const candidateIds = (data ?? []).map((p: any) => p.id);
  const { data: docs, error: docsError } = candidateIds.length
    ? await supabase
        .from('documents')
        .select('user_id, file_url')
        .in('user_id', candidateIds)
        .eq('doc_type', 'CNH')
    : { data: [], error: null };
  if (docsError) throw docsError;

  const documentByUser = new Map((docs ?? []).map((d: any) => [d.user_id, d.file_url]));

  return (data ?? []).map((p: any) => ({
    id: p.id,
    fullName: p.full_name,
    email: p.email || '',
    cpf: p.cpf || 'Não informado',
    birthDate: p.birth_date,
    rgNumber: p.rg_number,
    motherName: p.mother_name,
    cargo: p.cargo,
    departamento: p.departamento,
    submissionDate: p.created_at,
    documentPath: documentByUser.get(p.id) ?? null,
  }));
}

export function useOnboardingValidationData() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<PendingCandidate[]>({
    queryKey: ['pending-admissions'],
    queryFn: fetchPendingCandidates,
  });

  const approveMutation = useMutation({
    mutationFn: async (candidateId: string): Promise<{ accessLink: string | null; email: string }> => {
      const { data, error } = await supabase.functions.invoke('invite-employee', {
        body: { action: 'approve', profile_id: candidateId },
      });
      if (error || !data?.success) {
        let message = data?.error as string | undefined;
        if (!message) {
          try {
            message = (await (error as any)?.context?.json?.())?.error;
          } catch { /* mantem a mensagem generica */ }
        }
        throw new Error(message || error?.message || 'Não foi possível aprovar a admissão.');
      }
      return { accessLink: data.access_link ?? null, email: data.email };
    },
    onSuccess: (_data, candidateId) => {
      queryClient.setQueryData<PendingCandidate[]>(['pending-admissions'], (old) => (old ?? []).filter((c) => c.id !== candidateId));
    },
  });

  const viewCandidateDocument = async (documentPath: string): Promise<string> => {
    return getHrDocumentSignedUrl(documentPath);
  };

  return {
    candidates: data ?? [],
    loading: isLoading,
    approveCandidate: approveMutation.mutateAsync,
    viewCandidateDocument,
  };
}
