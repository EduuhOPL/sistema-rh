import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TimeAdjustment, AdjustmentStatus } from '../types/rh';

async function fetchAdjustments(): Promise<TimeAdjustment[]> {
  if (!isSupabaseConfigured) return [];

  // time_adjustments tem duas FKs para profiles (user_id e reviewed_by), por
  // isso o embed precisa dizer qual delas usar — sem "!user_id" o PostgREST
  // recusa a consulta por ambiguidade (erro PGRST201).
  const { data, error } = await supabase
    .from('time_adjustments')
    .select('*, profiles!user_id(full_name, cargo, departamento)')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((item: any) => ({
    id: item.id,
    user_id: item.user_id,
    userName: item.profiles?.full_name || 'Colaborador',
    userRole: item.profiles?.cargo || 'Colaborador',
    userDepartamento: item.profiles?.departamento || 'Geral',
    time_log_id: item.time_log_id,
    adjustment_type: item.adjustment_type,
    status: item.status,
    target_date: item.target_date,
    target_time: item.target_time,
    justificativa: item.justificativa,
    comprovante_url: item.comprovante_url,
    reviewed_by: item.reviewed_by,
    reviewed_at: item.reviewed_at,
    review_comment: item.review_comment,
    created_at: item.created_at,
  }));
}

export function useApprovals() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery<TimeAdjustment[]>({
    queryKey: ['time_adjustments'],
    queryFn: fetchAdjustments,
  });

  const mutation = useMutation({
    mutationFn: async ({
      id,
      newStatus,
      reviewerId,
      comment,
    }: {
      id: string;
      newStatus: AdjustmentStatus;
      reviewerId?: string;
      comment?: string;
    }) => {
      if (isSupabaseConfigured) {
        const { error: err } = await supabase
          .from('time_adjustments')
          .update({
            status: newStatus,
            reviewed_by: reviewerId || null,
            reviewed_at: new Date().toISOString(),
            review_comment: comment || null,
          })
          .eq('id', id);

        if (err) throw err;
      }
      return { id, newStatus, comment };
    },
    onSuccess: ({ id, newStatus, comment }) => {
      queryClient.setQueryData<TimeAdjustment[]>(['time_adjustments'], (old) => {
        const list = old ?? [];
        return list.map((item) =>
          item.id === id
            ? {
                ...item,
                status: newStatus,
                review_comment: comment || item.review_comment,
                reviewed_at: new Date().toISOString(),
              }
            : item
        );
      });
    },
  });

  const updateStatus = async (
    id: string,
    newStatus: AdjustmentStatus,
    reviewerId?: string,
    comment?: string
  ): Promise<boolean> => {
    try {
      await mutation.mutateAsync({ id, newStatus, reviewerId, comment });
      return true;
    } catch (err: any) {
      console.error('Erro ao atualizar ajuste no Supabase:', err);
      return false;
    }
  };

  return {
    adjustments: data ?? [],
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refresh: () => refetch().then(() => {}),
    updateStatus,
  };
}
