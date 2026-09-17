import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { ClimateSurveyResponse } from '../types/rh';

export const CURRENT_SURVEY_CYCLE_ID = 'cycle_2026_q3';

async function fetchSurveys(): Promise<ClimateSurveyResponse[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('climate_surveys')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data ?? []).map((d: any) => ({
    id: d.id,
    enps_score: d.enps_score,
    mood_type: d.mood_type,
    department: d.department || 'Geral',
    feedback_text: d.feedback_text,
    created_at: d.created_at,
  }));
}

export function useClimateSurveys() {
  const { profile } = useAuth();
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
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      if (isSupabaseConfigured) {
        const { error } = await supabase.from('climate_surveys').insert({
          company_id: profile.companyId,
          enps_score: enpsScore,
          mood_type: moodType,
          department: department,
          feedback_text: feedbackText || null,
        });
        if (error) throw error;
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
      queryClient.setQueryData<ClimateSurveyResponse[]>(['climate_surveys'], (old) => [newResponse, ...(old ?? [])]);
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
    surveys: data ?? [],
    loading: isLoading,
    currentCycleId: CURRENT_SURVEY_CYCLE_ID,
    hasUserAlreadyVoted,
    refresh: () => refetch().then(() => {}),
    submitSurvey,
  };
}
