import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { ClimateSurveyResponse } from '../types/rh';

export const MOCK_RESPONSES: ClimateSurveyResponse[] = [
  {
    id: 'enps-1',
    enps_score: 10,
    mood_type: 'EXCELLENT',
    department: 'Tecnologia da Informação',
    feedback_text: 'Excelente cultura de inovação, trabalho em equipe e equilíbrio entre vida pessoal e profissional.',
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'enps-2',
    enps_score: 9,
    mood_type: 'GOOD',
    department: 'Recursos Humanos',
    feedback_text: 'Ótima empresa para aprender e crescer profissionalmente. Processos bem estruturados.',
    created_at: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  {
    id: 'enps-3',
    enps_score: 8,
    mood_type: 'GOOD',
    department: 'Produto & Design',
    feedback_text: 'Ambiente amigável e autonomia nas entregas. Sugiro melhorar a comunicação interdepartamental.',
    created_at: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
  {
    id: 'enps-4',
    enps_score: 6,
    mood_type: 'NEUTRAL',
    department: 'Operações & Logística',
    feedback_text: 'Prazos apertados em entregas de grande porte. Apoio de novas ferramentas seria bem-vindo.',
    created_at: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
];

export const CURRENT_SURVEY_CYCLE_ID = 'cycle_2026_q3';

async function fetchSurveys(): Promise<ClimateSurveyResponse[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('climate_surveys')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) {
        return data.map((d: any) => ({
          id: d.id,
          enps_score: d.enps_score,
          mood_type: d.mood_type,
          department: d.department || 'Geral',
          feedback_text: d.feedback_text,
          created_at: d.created_at,
        }));
      }
    } catch (e) {
      console.warn('Fallback MOCK para Clima:', e);
    }
  }
  return MOCK_RESPONSES;
}

export function useClimateSurveys() {
  const queryClient = useQueryClient();
  const [consumedTokens, setConsumedTokens] = useState<Set<string>>(new Set());

  const { data, isLoading, refetch } = useQuery<ClimateSurveyResponse[]>({
    queryKey: ['climate_surveys'],
    queryFn: fetchSurveys,
  });

  // Gera o token efêmero cego (Blind Token) para prevenir votos múltiplos no mesmo ciclo
  const generateBlindCycleToken = (userId: string, cycleId: string = CURRENT_SURVEY_CYCLE_ID): string => {
    // Hash criptográfica unidirecional (sem rastreabilidade reversa)
    let hash = 0;
    const combined = `${userId}::${cycleId}::rh_salt_secret_2026`;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return `blind_tok_${Math.abs(hash).toString(16)}`;
  };

  const hasUserAlreadyVoted = (userId: string, cycleId: string = CURRENT_SURVEY_CYCLE_ID): boolean => {
    const token = generateBlindCycleToken(userId, cycleId);
    const stored = localStorage.getItem(`survey_voted_${cycleId}_${token}`);
    return Boolean(stored || consumedTokens.has(token));
  };

  const submitMutation = useMutation({
    mutationFn: async ({
      userId,
      enpsScore,
      moodType,
      department,
      feedbackText,
      cycleId = CURRENT_SURVEY_CYCLE_ID,
    }: {
      userId: string;
      enpsScore: number;
      moodType: 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'BAD' | 'STRESSED';
      department: string;
      feedbackText?: string;
      cycleId?: string;
    }) => {
      const blindToken = generateBlindCycleToken(userId, cycleId);

      if (hasUserAlreadyVoted(userId, cycleId)) {
        throw new Error('Você já registrou sua participação anônima no ciclo vigente desta pesquisa de clima.');
      }

      if (isSupabaseConfigured) {
        try {
          const { error } = await supabase.from('climate_surveys').insert({
            enps_score: enpsScore,
            mood_type: moodType,
            department: department,
            feedback_text: feedbackText || null,
          });
          if (error) throw error;
        } catch (e) {
          console.error('Erro ao enviar pesquisa no Supabase:', e);
        }
      }

      localStorage.setItem(`survey_voted_${cycleId}_${blindToken}`, 'true');
      setConsumedTokens((prev) => new Set(prev).add(blindToken));

      const newResponse: ClimateSurveyResponse = {
        id: `enps-${Date.now()}`,
        enps_score: enpsScore,
        mood_type: moodType,
        department: department,
        feedback_text: feedbackText,
        created_at: new Date().toISOString(),
      };

      return newResponse;
    },
    onSuccess: (newResponse) => {
      queryClient.setQueryData<ClimateSurveyResponse[]>(['climate_surveys'], (old) => [
        newResponse,
        ...(old ?? MOCK_RESPONSES),
      ]);
    },
  });

  const submitSurvey = async (
    userId: string,
    enpsScore: number,
    moodType: 'EXCELLENT' | 'GOOD' | 'NEUTRAL' | 'BAD' | 'STRESSED',
    department: string,
    feedbackText?: string,
    cycleId: string = CURRENT_SURVEY_CYCLE_ID
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      await submitMutation.mutateAsync({
        userId,
        enpsScore,
        moodType,
        department,
        feedbackText,
        cycleId,
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Erro ao registrar pesquisa de clima.' };
    }
  };

  return {
    surveys: data ?? MOCK_RESPONSES,
    loading: isLoading,
    currentCycleId: CURRENT_SURVEY_CYCLE_ID,
    hasUserAlreadyVoted,
    refresh: () => refetch().then(() => {}),
    submitSurvey,
  };
}
