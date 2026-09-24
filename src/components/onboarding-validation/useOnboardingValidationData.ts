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

export interface DismissedPerson {
  id: string;
  fullName: string;
  email: string;
  cargo: string;
  departamento: string;
  deactivatedAt: string;
  deactivatedByName: string | null;
}

async function fetchDismissed(): Promise<DismissedPerson[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('profiles_detail')
    .select('id, full_name, email, cargo, departamento, deactivated_at, deactivated_by')
    .eq('is_active', false)
    .not('deactivated_at', 'is', null)
    .order('deactivated_at', { ascending: false });
  if (error) throw error;

  const authorIds = [...new Set((data ?? []).map((p: any) => p.deactivated_by).filter(Boolean))] as string[];
  const { data: authors } = authorIds.length
    ? await supabase.from('profiles').select('id, full_name').in('id', authorIds)
    : { data: [] };
  const nameById = new Map((authors ?? []).map((a: any) => [a.id, a.full_name]));

  return (data ?? []).map((p: any) => ({
    id: p.id,
    fullName: p.full_name,
    email: p.email || '',
    cargo: p.cargo || '',
    departamento: p.departamento || '',
    deactivatedAt: p.deactivated_at,
    deactivatedByName: (p.deactivated_by && nameById.get(p.deactivated_by)) || null,
  }));
}

async function fetchPendingCandidates(): Promise<PendingCandidate[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('profiles_detail')
    .select('id, full_name, email, cpf, birth_date, rg_number, mother_name, cargo, departamento, created_at')
    .eq('is_active', false)
    .is('deactivated_at', null) // ex-colaboradores desligados ficam na fila de desligados, nao aqui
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

  const dismissedQuery = useQuery<DismissedPerson[]>({
    queryKey: ['dismissed-people'],
    queryFn: fetchDismissed,
  });

  const reactivateMutation = useMutation({
    mutationFn: async (personId: string): Promise<{ accessLink: string | null; email: string }> => {
      const { data, error } = await supabase.functions.invoke('invite-employee', {
        body: { action: 'reactivate', profile_id: personId },
      });
      if (error || !data?.success) {
        let message = data?.error as string | undefined;
        if (!message) {
          try {
            message = (await (error as any)?.context?.json?.())?.error;
          } catch { /* mantem a mensagem generica */ }
        }
        throw new Error(message || error?.message || 'Não foi possível reativar o colaborador.');
      }
      return { accessLink: data.access_link ?? null, email: data.email };
    },
    onSuccess: (_d, personId) => {
      queryClient.setQueryData<DismissedPerson[]>(['dismissed-people'], (old) => (old ?? []).filter((x) => x.id !== personId));
    },
  });

  const viewCandidateDocument = async (documentPath: string): Promise<string> => {
    return getHrDocumentSignedUrl(documentPath);
  };

  return {
    candidates: data ?? [],
    loading: isLoading,
    approveCandidate: approveMutation.mutateAsync,
    dismissed: dismissedQuery.data ?? [],
    reactivatePerson: reactivateMutation.mutateAsync,
    viewCandidateDocument,
  };
}
