import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { PdiGoal } from '../types/rh';

const MOCK_PDI_GOALS: PdiGoal[] = [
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

export function useEvaluations() {
  const [goals, setGoals] = useState<PdiGoal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.from('pdi_goals').select('*');
        if (error) throw error;
        if (data && data.length > 0) {
          setGoals(
            data.map((g: any) => ({
              id: g.id,
              user_id: g.user_id,
              title: g.title,
              description: g.description,
              category: g.category,
              due_date: g.due_date,
              status: g.status,
              created_at: g.created_at,
            }))
          );
          setLoading(false);
          return;
        }
      } catch (e) {
        console.warn('Fallback MOCK para PDI:', e);
      }
    }
    setGoals(MOCK_PDI_GOALS);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const addGoal = (newGoal: Omit<PdiGoal, 'id' | 'created_at'>) => {
    const goalItem: PdiGoal = {
      ...newGoal,
      id: `pdi-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setGoals((prev) => [goalItem, ...prev]);
  };

  const toggleGoalStatus = (goalId: string) => {
    setGoals((prev) =>
      prev.map((item) => {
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
      })
    );
  };

  return { goals, loading, refresh: fetchGoals, addGoal, toggleGoalStatus };
}
