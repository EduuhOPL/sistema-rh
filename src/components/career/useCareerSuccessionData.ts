import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { CareerTrackLevel, SuccessionPlan } from '../../types/rh';

async function fetchCareerLevels(): Promise<CareerTrackLevel[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase.from('career_tracks').select('*').order('track_name').order('level_order');
  if (error) throw error;

  return (data ?? []).map((t: any) => ({
    id: t.id,
    track_name: t.track_name,
    level_order: t.level_order,
    role_title: t.role_title,
    salary_range_min: Number(t.salary_range_min),
    salary_range_max: Number(t.salary_range_max),
    description: t.description ?? undefined,
    required_competencies: t.required_competencies || [],
  }));
}

async function fetchSuccessionPlans(): Promise<SuccessionPlan[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('succession_plans')
    .select('*, incumbent:profiles!current_incumbent_id(full_name), successor:profiles!successor_id(full_name, cargo)')
    .order('created_at', { ascending: false });
  if (error) throw error;

  return (data ?? []).map((p: any) => ({
    id: p.id,
    key_role_title: p.key_role_title,
    current_incumbent_name: p.incumbent?.full_name ?? 'Não definido',
    successor_id: p.successor_id,
    successor_name: p.successor?.full_name ?? 'Colaborador',
    successor_cargo: p.successor?.cargo ?? '',
    readiness: p.readiness,
    gap_analysis: p.gap_analysis ?? '',
    development_actions: p.development_actions ?? '',
  }));
}

export function useCareerSuccessionData() {
  const levelsQuery = useQuery<CareerTrackLevel[]>({ queryKey: ['career_tracks'], queryFn: fetchCareerLevels });
  const plansQuery = useQuery<SuccessionPlan[]>({ queryKey: ['succession_plans'], queryFn: fetchSuccessionPlans });

  return {
    careerLevels: levelsQuery.data ?? [],
    successionPlans: plansQuery.data ?? [],
    loading: levelsQuery.isLoading || plansQuery.isLoading,
  };
}
