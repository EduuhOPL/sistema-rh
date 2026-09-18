import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { CareerTrackLevel, ReadinessLevel, SuccessionPlan } from '../../types/rh';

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

export interface EmployeeOption {
  id: string;
  fullName: string;
  cargo: string;
}

async function fetchEmployeeOptions(): Promise<EmployeeOption[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, cargo')
    .eq('is_active', true)
    .eq('is_platform_owner', false)
    .order('full_name');
  if (error) throw error;

  return (data ?? []).map((p: any) => ({ id: p.id, fullName: p.full_name, cargo: p.cargo }));
}

export interface NewCareerLevelInput {
  trackName: string;
  levelOrder: number;
  roleTitle: string;
  salaryMin: number;
  salaryMax: number;
  description: string;
  competencies: { name: string; requiredLevel: number }[];
}

export interface NewSuccessionPlanInput {
  keyRoleTitle: string;
  currentIncumbentId: string | null;
  successorId: string;
  readiness: ReadinessLevel;
  gapAnalysis: string;
  developmentActions: string;
}

export function useCareerSuccessionData() {
  const { profile } = useAuth();
  const queryClient = useQueryClient();

  const levelsQuery = useQuery<CareerTrackLevel[]>({ queryKey: ['career_tracks'], queryFn: fetchCareerLevels });
  const plansQuery = useQuery<SuccessionPlan[]>({ queryKey: ['succession_plans'], queryFn: fetchSuccessionPlans });
  const employeesQuery = useQuery<EmployeeOption[]>({ queryKey: ['career-employee-options'], queryFn: fetchEmployeeOptions });

  const createLevelMutation = useMutation({
    mutationFn: async (input: NewCareerLevelInput) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { error } = await supabase.from('career_tracks').insert({
        company_id: profile.companyId,
        track_name: input.trackName,
        level_order: input.levelOrder,
        role_title: input.roleTitle,
        salary_range_min: input.salaryMin,
        salary_range_max: input.salaryMax,
        description: input.description || null,
        required_competencies: input.competencies,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['career_tracks'] }),
  });

  const createPlanMutation = useMutation({
    mutationFn: async (input: NewSuccessionPlanInput) => {
      if (!profile?.companyId) throw new Error('Não foi possível identificar sua empresa.');

      const { error } = await supabase.from('succession_plans').insert({
        company_id: profile.companyId,
        key_role_title: input.keyRoleTitle,
        current_incumbent_id: input.currentIncumbentId,
        successor_id: input.successorId,
        readiness: input.readiness,
        gap_analysis: input.gapAnalysis || null,
        development_actions: input.developmentActions || null,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['succession_plans'] }),
  });

  const queryError = levelsQuery.error ?? plansQuery.error;

  return {
    careerLevels: levelsQuery.data ?? [],
    successionPlans: plansQuery.data ?? [],
    employees: employeesQuery.data ?? [],
    loading: levelsQuery.isLoading || plansQuery.isLoading,
    error: queryError ? (queryError as Error).message : null,
    createCareerLevel: createLevelMutation.mutateAsync,
    createSuccessionPlan: createPlanMutation.mutateAsync,
  };
}
