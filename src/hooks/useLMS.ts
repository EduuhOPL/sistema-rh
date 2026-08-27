import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { Training } from '../types/rh';

export const MOCK_TRAININGS: Training[] = [
  {
    id: 'tr-101',
    title: 'Onboarding & Cultura Corporativa 2026',
    description: 'Trilha essencial para novos colaboradores entenderem a missão, valores, políticas e conduta ética da organização.',
    category: 'Institucional',
    workload_hours: 4,
    modulesCount: 5,
    progressPercent: 100,
    isCompleted: true,
  },
  {
    id: 'tr-102',
    title: 'Segurança da Informação e LGPD no RH',
    description: 'Diretrizes legais e melhores práticas de proteção de dados sensíveis de colaboradores e candidatos.',
    category: 'Compliance',
    workload_hours: 6,
    modulesCount: 4,
    progressPercent: 65,
    isCompleted: false,
  },
  {
    id: 'tr-103',
    title: 'Liderança Humanizada e Gestão de Pessoas',
    description: 'Capacitação executiva para gestores sobre inteligência emocional, escuta ativa e feedback construtivo.',
    category: 'Liderança',
    workload_hours: 12,
    modulesCount: 8,
    progressPercent: 20,
    isCompleted: false,
  },
  {
    id: 'tr-104',
    title: 'Diversidade, Equidade e Inclusão (DEI)',
    description: 'Curso prático para promoção de um ambiente de trabalho acolhedor, representativo e livre de viés inconsciente.',
    category: 'Cultura',
    workload_hours: 3,
    modulesCount: 3,
    progressPercent: 0,
    isCompleted: false,
  },
];

async function fetchTrainings(): Promise<Training[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.from('trainings').select('*');
      if (error) throw error;
      if (data && data.length > 0) {
        return data.map((t: any) => ({
          id: t.id,
          title: t.title,
          description: t.description,
          category: t.category,
          workload_hours: t.workload_hours,
          modulesCount: 4,
          progressPercent: 0,
          isCompleted: false,
        }));
      }
    } catch (e) {
      console.warn('Fallback MOCK para LMS:', e);
    }
  }
  return MOCK_TRAININGS;
}

export function useLMS() {
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery<Training[]>({
    queryKey: ['trainings'],
    queryFn: fetchTrainings,
  });

  const updateProgress = (trainingId: string, progress: number) => {
    queryClient.setQueryData<Training[]>(['trainings'], (old) => {
      const list = old ?? MOCK_TRAININGS;
      return list.map((item) =>
        item.id === trainingId
          ? {
              ...item,
              progressPercent: progress,
              isCompleted: progress >= 100,
            }
          : item
      );
    });
  };

  return {
    trainings: data ?? MOCK_TRAININGS,
    loading: isLoading,
    refresh: () => refetch().then(() => {}),
    updateProgress,
  };
}
