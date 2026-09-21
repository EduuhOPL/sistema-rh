import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';

export type RequestType =
  | 'ACESSO' | 'CORRECAO' | 'ELIMINACAO' | 'PORTABILIDADE' | 'INFORMACAO' | 'REVOGACAO_CONSENTIMENTO' | 'OUTRO';
export type RequestStatus = 'ABERTA' | 'EM_ANALISE' | 'ATENDIDA' | 'RECUSADA';

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  ACESSO: 'Acesso aos meus dados',
  CORRECAO: 'Correção de dados',
  ELIMINACAO: 'Eliminação de dados',
  PORTABILIDADE: 'Portabilidade',
  INFORMACAO: 'Informação sobre o tratamento',
  REVOGACAO_CONSENTIMENTO: 'Revogação de consentimento',
  OUTRO: 'Outro',
};

export interface PrivacyRequest {
  id: string;
  subjectId: string;
  subjectName: string;
  type: RequestType;
  details: string;
  status: RequestStatus;
  dueDate: string;
  resolution: string;
  createdAt: string;
}

export interface EmployeeOption {
  id: string;
  fullName: string;
  isActive: boolean;
}

async function fetchRequests(): Promise<PrivacyRequest[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('data_subject_requests')
    .select('id, subject_id, request_type, details, status, due_date, resolution, created_at, subject:profiles!subject_id(full_name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r: any) => ({
    id: r.id,
    subjectId: r.subject_id,
    subjectName: r.subject?.full_name ?? '—',
    type: r.request_type,
    details: r.details ?? '',
    status: r.status,
    dueDate: r.due_date,
    resolution: r.resolution ?? '',
    createdAt: r.created_at,
  }));
}

async function fetchEmployees(): Promise<EmployeeOption[]> {
  const { data, error } = await supabase
    .from('profiles_detail')
    .select('id, full_name, is_active')
    .eq('is_platform_owner', false)
    .order('full_name');
  if (error) throw error;
  return (data ?? []).map((p: any) => ({ id: p.id, fullName: p.full_name, isActive: p.is_active }));
}

export function usePrivacyData() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'RH_ADMIN';
  const queryClient = useQueryClient();

  const requestsQuery = useQuery<PrivacyRequest[]>({ queryKey: ['privacy-requests'], queryFn: fetchRequests });
  const employeesQuery = useQuery<EmployeeOption[]>({
    queryKey: ['privacy-employees'],
    queryFn: fetchEmployees,
    enabled: isAdmin,
  });

  const createRequest = useMutation({
    mutationFn: async (input: { subjectId: string; type: RequestType; details: string }) => {
      const { error } = await supabase.from('data_subject_requests').insert({
        subject_id: input.subjectId,
        requested_by: profile?.id,
        request_type: input.type,
        details: input.details || null,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['privacy-requests'] }),
  });

  const resolveRequest = useMutation({
    mutationFn: async (input: { id: string; status: RequestStatus; resolution: string }) => {
      const done = input.status === 'ATENDIDA' || input.status === 'RECUSADA';
      const { error } = await supabase
        .from('data_subject_requests')
        .update({
          status: input.status,
          resolution: input.resolution || null,
          resolved_by: done ? profile?.id : null,
          resolved_at: done ? new Date().toISOString() : null,
        })
        .eq('id', input.id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['privacy-requests'] }),
  });

  const exportData = async (userId: string): Promise<unknown> => {
    const { data, error } = await supabase.rpc('export_personal_data', { p_user_id: userId });
    if (error) throw error;
    return data;
  };

  /**
   * Elimina dados opcionais de ex-colaborador. Ordem segura: primeiro os ARQUIVOS no Storage;
   * so se todos forem removidos, a RPC apaga as linhas (assim nada fica orfao nem se perde o caminho).
   */
  const eraseOptionalData = async (userId: string): Promise<Record<string, number>> => {
    const { data: docs, error: docsError } = await supabase.from('documents').select('file_url').eq('user_id', userId);
    if (docsError) throw docsError;

    const paths = (docs ?? []).map((d: any) => d.file_url).filter((p: string) => p && !/^https?:\/\//.test(p));
    if (paths.length > 0) {
      const { error: storageError } = await supabase.storage.from('hr-documents').remove(paths);
      if (storageError) throw new Error(`Falha ao remover arquivos; nada foi apagado do banco: ${storageError.message}`);
    }

    const { data, error } = await supabase.rpc('erase_employee_optional_data', { p_user_id: userId });
    if (error) throw error;
    return data as Record<string, number>;
  };

  return {
    isAdmin,
    requests: requestsQuery.data ?? [],
    loading: requestsQuery.isLoading,
    error: requestsQuery.error ? (requestsQuery.error as Error).message : null,
    employees: employeesQuery.data ?? [],
    createRequest: createRequest.mutateAsync,
    resolveRequest: resolveRequest.mutateAsync,
    exportData,
    eraseOptionalData,
  };
}
