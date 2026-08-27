import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { PdiGoal } from '../types/rh';

export const MOCK_PDI_GOALS: PdiGoal[] = [
  {
    id: 'pdi-01',
    user_id: 'usr-colab-101',
    title: 'Certificação AWS Solutions Architect Associate',
    description: 'Aprofundamento técnico em arquitetura de nuvem e segurança distribuída.',
    category: 'Técnica',
    due_date: '2026-10-31',
    status: 'EM_ANDAMENTO',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pdi-02',
    user_id: 'usr-colab-101',
    title: 'Workshop de Comunicação Assertiva para Liderança',
    description: 'Desenvolvimento de soft skills e apresentação de projetos para diretoria.',
    category: 'Liderança',
    due_date: '2026-09-15',
    status: 'CONCLUIDO',
    created_at: new Date().toISOString(),
  },
  {
    id: 'pdi-03',
    user_id: 'usr-colab-101',
    title: 'Mentoria Externa de Arquitetura Microfrontends',
    description: 'Participação em sessões mensais de mentoria técnica para evolução da plataforma.',
    category: 'Inovação',
    due_date: '2026-12-20',
    status: 'NAO_INICIADO',
    created_at: new Date().toISOString(),
  },
];

async function fetchGoals(): Promise<PdiGoal[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from('pdi_goals').select('*');
      if (error) throw error;
      if (data && data.length > 0) {
        return data.map((g: any) => ({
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
    } catch (e) {
      console.warn('Fallback MOCK para PDI:', e);
    }
  }
  return MOCK_PDI_GOALS;
}

export function useEvaluations() {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery<PdiGoal[]>({
    queryKey: ['pdi_goals'],
    queryFn: fetchGoals,
  });

  const addGoal = (newGoal: Omit<PdiGoal, 'id' | 'created_at'>) => {
    const goalItem: PdiGoal = {
      ...newGoal,
      id: `pdi-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    queryClient.setQueryData<PdiGoal[]>(['pdi_goals'], (old) => [goalItem, ...(old ?? MOCK_PDI_GOALS)]);
  };

  const toggleGoalStatus = (goalId: string) => {
    queryClient.setQueryData<PdiGoal[]>(['pdi_goals'], (old) => {
      const list = old ?? MOCK_PDI_GOALS;
      return list.map((item) => {
        if (item.id === goalId) {
          const nextStatus =
            item.status === 'NAO_INICIADO'
              ? 'EM_ANDAMENTO'
              : item.status === 'EM_ANDAMENTO'
              ? 'CONCLUIDO'
              : 'NAO_INICIADO';
          return { ...item, status: nextStatus };
        }
        return item;
      });
    });
  };

  return {
    goals: data ?? MOCK_PDI_GOALS,
    loading: isLoading,
    refresh: () => refetch().then(() => {}),
    addGoal,
    toggleGoalStatus,
  };
}
