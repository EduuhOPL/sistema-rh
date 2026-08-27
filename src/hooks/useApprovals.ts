import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { TimeAdjustment, AdjustmentStatus } from '../types/rh';

export const MOCK_ADJUSTMENTS: TimeAdjustment[] = [
  {
    id: 'adj-001',
    user_id: 'usr-colab-101',
    userName: 'Eduardo Souza',
    userRole: 'Engenheiro de Software Sênior',
    userDepartamento: 'Tecnologia',
    adjustment_type: 'ESQUECIMENTO_PONTO',
    status: 'PENDING',
    target_date: '2026-08-12',
    target_time: '18:05:00',
    justificativa: 'Esqueci de registrar a saída do expediente pois precisei sair às pressas para um atendimento médico.',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: 'adj-002',
    user_id: 'usr-colab-102',
    userName: 'Ana Paula Rocha',
    userRole: 'Analista de RH Pleno',
    userDepartamento: 'Recursos Humanos',
    adjustment_type: 'ATESTADO_MEDICO',
    status: 'PENDING',
    target_date: '2026-08-11',
    target_time: null,
    justificativa: 'Atestado médico de 1 dia relativo a consulta dermatológica acompanhado de comprovante.',
    comprovante_url: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=600',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
  {
    id: 'adj-003',
    user_id: 'usr-colab-103',
    userName: 'Lucas Fernandes',
    userRole: 'Designer UX/UI',
    userDepartamento: 'Produto & Design',
    adjustment_type: 'SOLICITACAO_FOLGA',
    status: 'PENDING',
    target_date: '2026-08-20',
    target_time: null,
    justificativa: 'Solicitação de folga compensatória referente ao banco de horas acumulado no projeto LaunchPad.',
    created_at: new Date(Date.now() - 3600000 * 5).toISOString(),
  },
];

async function fetchAdjustments(): Promise<TimeAdjustment[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error: err } = await supabase
        .from('time_adjustments')
        .select('*, profiles(full_name, cargo, departamento)')
        .order('created_at', { ascending: false });

      if (err) throw err;

      if (data && data.length > 0) {
        return data.map((item: any) => ({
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
    } catch (err: any) {
      console.warn('Fallback MOCK para aprovações:', err.message);
      return MOCK_ADJUSTMENTS;
    }
  }

  return MOCK_ADJUSTMENTS;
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
        const list = old ?? MOCK_ADJUSTMENTS;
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
    adjustments: data ?? MOCK_ADJUSTMENTS,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    refresh: () => refetch().then(() => {}),
    updateStatus,
  };
}
