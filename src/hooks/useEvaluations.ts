import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { PdiGoal } from '../types/rh';

async function fetchGoals(userId: string): Promise<PdiGoal[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase.from('pdi_goals').select('*').eq('user_id', userId).order('due_date', { ascending: true });
  if (error) throw error;

  return (data ?? []).map((g: any) => ({
    id: g.id,
    user_id: g.user_id,
    title: g.title,
    description: g.description,
    category: g.category,
    due_date: g.due_date,
    status: g.status,
    created_at: g.created_at,
  }));
}

export function useEvaluations() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery<PdiGoal[]>({
    queryKey: ['pdi_goals', profile?.id],
    queryFn: () => fetchGoals(profile!.id),
    enabled: Boolean(profile?.id),
  });

  const addGoalMutation = useMutation({
    mutationFn: async (newGoal: Omit<PdiGoal, 'id' | 'created_at'>) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { data: inserted, error } = await supabase
        .from('pdi_goals')
        .insert({
          company_id: profile.companyId,
          user_id: newGoal.user_id,
          title: newGoal.title,
          description: newGoal.description,
          category: newGoal.category,
          due_date: newGoal.due_date,
          status: newGoal.status,
        })
        .select()
        .single();
      if (error) throw error;
      return inserted as PdiGoal;
    },
    onSuccess: (inserted) => {
      queryClient.setQueryData<PdiGoal[]>(['pdi_goals', profile?.id], (old) => [inserted, ...(old ?? [])]);
    },
  });

  const toggleGoalStatusMutation = useMutation({
    mutationFn: async (goal: PdiGoal) => {
      const nextStatus =
        goal.status === 'NAO_INICIADO' ? 'EM_ANDAMENTO' : goal.status === 'EM_ANDAMENTO' ? 'CONCLUIDO' : 'NAO_INICIADO';
      const { error } = await supabase.from('pdi_goals').update({ status: nextStatus }).eq('id', goal.id);
      if (error) throw error;
      return nextStatus;
    },
    onSuccess: (nextStatus, goal) => {
      queryClient.setQueryData<PdiGoal[]>(['pdi_goals', profile?.id], (old) =>
        (old ?? []).map((item) => (item.id === goal.id ? { ...item, status: nextStatus as PdiGoal['status'] } : item))
      );
    },
  });

  return {
    goals: data ?? [],
    loading: isLoading,
    refresh: () => refetch().then(() => {}),
    addGoal: addGoalMutation.mutateAsync,
    toggleGoalStatus: (goal: PdiGoal) => toggleGoalStatusMutation.mutateAsync(goal),
  };
}
