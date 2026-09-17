import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { NewTrainingFormData, TrainingTrack, UserTrainingProgress } from './types';

async function fetchTrainings(): Promise<TrainingTrack[]> {
  if (!isSupabaseConfigured) return [];

  const { data: trainings, error } = await supabase.from('trainings').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  if (!trainings || trainings.length === 0) return [];

  const { data: modules, error: modulesError } = await supabase
    .from('training_modules')
    .select('*')
    .in('training_id', trainings.map((t: any) => t.id))
    .order('order_index', { ascending: true });
  if (modulesError) throw modulesError;

  return trainings.map((t: any) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    category: t.category,
    workloadHours: t.workload_hours,
    modules: (modules ?? [])
      .filter((m: any) => m.training_id === t.id)
      .map((m: any) => ({
        id: m.id,
        title: m.title,
        videoUrl: m.video_url || undefined,
        pdfUrl: m.pdf_url || undefined,
        quiz: m.quiz_json || undefined,
      })),
  }));
}

async function fetchUserProgress(userId: string): Promise<Record<string, UserTrainingProgress>> {
  if (!isSupabaseConfigured) return {};

  const { data, error } = await supabase.from('user_trainings').select('*').eq('user_id', userId);
  if (error) throw error;

  const map: Record<string, UserTrainingProgress> = {};
  (data ?? []).forEach((row: any) => {
    map[row.training_id] = {
      trainingId: row.training_id,
      progressPercent: Number(row.progress_percent) || 0,
      score: row.score ?? undefined,
      status: row.status,
      completedAt: row.completed_at ?? undefined,
      certificateCode: row.certificate_code ?? undefined,
    };
  });
  return map;
}

export function useLMSData() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const trainingsQuery = useQuery<TrainingTrack[]>({
    queryKey: ['trainings'],
    queryFn: fetchTrainings,
  });

  const progressQuery = useQuery<Record<string, UserTrainingProgress>>({
    queryKey: ['user_trainings', profile?.id],
    queryFn: () => fetchUserProgress(profile!.id),
    enabled: Boolean(profile?.id),
  });

  const createTrainingMutation = useMutation({
    mutationFn: async (formData: NewTrainingFormData): Promise<TrainingTrack> => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { data: training, error } = await supabase
        .from('trainings')
        .insert({
          company_id: profile.companyId,
          title: formData.title,
          description: formData.description,
          category: formData.category,
          workload_hours: formData.workloadHours,
          created_by: profile?.id,
        })
        .select()
        .single();
      if (error) throw error;

      const { data: mod, error: modError } = await supabase
        .from('training_modules')
        .insert({
          training_id: training.id,
          title: `Módulo Introdução - ${formData.title}`,
          video_url: formData.videoUrl || null,
          order_index: 1,
        })
        .select()
        .single();
      if (modError) throw modError;

      return {
        id: training.id,
        title: training.title,
        description: training.description,
        category: training.category,
        workloadHours: training.workload_hours,
        modules: [{ id: mod.id, title: mod.title, videoUrl: mod.video_url || undefined }],
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trainings'] });
    },
  });

  const saveProgressMutation = useMutation({
    mutationFn: async (progress: UserTrainingProgress) => {
      if (!profile?.id) return;
      const { error } = await supabase.from('user_trainings').upsert(
        {
          user_id: profile.id,
          training_id: progress.trainingId,
          progress_percent: progress.progressPercent,
          score: progress.score ?? null,
          status: progress.status,
          completed_at: progress.completedAt ?? null,
          certificate_code: progress.certificateCode ?? null,
        },
        { onConflict: 'user_id,training_id' }
      );
      if (error) throw error;
    },
    onSuccess: (_data, progress) => {
      queryClient.setQueryData<Record<string, UserTrainingProgress>>(['user_trainings', profile?.id], (old) => ({
        ...(old ?? {}),
        [progress.trainingId]: progress,
      }));
    },
  });

  return {
    trainings: trainingsQuery.data ?? [],
    loading: trainingsQuery.isLoading,
    userProgress: progressQuery.data ?? {},
    createTraining: createTrainingMutation.mutateAsync,
    saveProgress: saveProgressMutation.mutateAsync,
  };
}
