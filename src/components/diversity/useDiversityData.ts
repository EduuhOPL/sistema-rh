import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { DiversityMetricSummary } from '../../types/rh';

const BLACK_CATEGORIES = ['Preta', 'Parda'];

interface RawDemographic {
  user_id: string;
  gender_identity: string | null;
  race_ethnicity: string | null;
  is_pcd: boolean;
}

function groupByCategory(rows: RawDemographic[], field: 'gender_identity' | 'race_ethnicity') {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[field];
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const total = rows.filter((r) => r[field]).length;
  return Array.from(counts.entries()).map(([category, count]) => ({
    category,
    count,
    percentage: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
  }));
}

async function fetchDiversityMetrics(): Promise<DiversityMetricSummary> {
  const empty: DiversityMetricSummary = {
    totalRespondents: 0,
    genderDistribution: [],
    raceDistribution: [],
    pcdCount: 0,
    pcdPercentage: 0,
    femaleInLeadershipPercentage: 0,
    blackInLeadershipPercentage: 0,
    genderPayEquityRatio: 0,
  };
  if (!isSupabaseConfigured) return empty;

  const { data: demographics, error } = await supabase
    .from('diversity_demographics')
    .select('user_id, gender_identity, race_ethnicity, is_pcd');
  if (error) throw error;

  const rows = (demographics ?? []) as RawDemographic[];
  if (rows.length === 0) return empty;

  const userIds = rows.map((r) => r.user_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, role, base_salary')
    .in('id', userIds);
  if (profilesError) throw profilesError;

  const profileById = new Map((profiles ?? []).map((p: any) => [p.id, p]));

  const leaders = rows.filter((r) => {
    const p = profileById.get(r.user_id);
    return p && (p.role === 'GESTOR' || p.role === 'RH_ADMIN');
  });

  const femaleLeaders = leaders.filter((r) => (r.gender_identity ?? '').startsWith('Mulher'));
  const blackLeaders = leaders.filter((r) => r.race_ethnicity && BLACK_CATEGORIES.includes(r.race_ethnicity));

  const salariesByGender = (prefix: string) =>
    rows
      .filter((r) => (r.gender_identity ?? '').startsWith(prefix))
      .map((r) => Number(profileById.get(r.user_id)?.base_salary ?? 0))
      .filter((v) => v > 0);

  const femaleSalaries = salariesByGender('Mulher');
  const maleSalaries = salariesByGender('Homem');
  const avg = (arr: number[]) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
  const avgFemale = avg(femaleSalaries);
  const avgMale = avg(maleSalaries);

  const pcdCount = rows.filter((r) => r.is_pcd).length;

  return {
    totalRespondents: rows.length,
    genderDistribution: groupByCategory(rows, 'gender_identity'),
    raceDistribution: groupByCategory(rows, 'race_ethnicity'),
    pcdCount,
    pcdPercentage: Number(((pcdCount / rows.length) * 100).toFixed(1)),
    femaleInLeadershipPercentage: leaders.length > 0 ? Number(((femaleLeaders.length / leaders.length) * 100).toFixed(1)) : 0,
    blackInLeadershipPercentage: leaders.length > 0 ? Number(((blackLeaders.length / leaders.length) * 100).toFixed(1)) : 0,
    genderPayEquityRatio: avgMale > 0 ? Number((avgFemale / avgMale).toFixed(3)) : 0,
  };
}

export interface MyDiversityReport {
  gender_identity: string | null;
  sexual_orientation: string | null;
  race_ethnicity: string | null;
  is_pcd: boolean;
  pcd_type: string | null;
}

async function fetchMyReport(userId: string): Promise<MyDiversityReport | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('diversity_demographics')
    .select('gender_identity, sexual_orientation, race_ethnicity, is_pcd, pcd_type')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function useDiversityMetrics() {
  const { data, isLoading } = useQuery<DiversityMetricSummary>({
    queryKey: ['diversity_metrics'],
    queryFn: fetchDiversityMetrics,
  });
  return { metrics: data ?? null, loading: isLoading };
}

export function useMyDiversityReport(userId: string | undefined) {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<MyDiversityReport | null>({
    queryKey: ['my_diversity_report', userId],
    queryFn: () => fetchMyReport(userId as string),
    enabled: Boolean(userId),
  });

  const submitMutation = useMutation({
    mutationFn: async (report: MyDiversityReport) => {
      if (!userId) throw new Error('Sessão não encontrada.');
      const { data: caller, error: callerError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', userId)
        .single();
      if (callerError || !caller) throw new Error('Não foi possível identificar a empresa do usuário.');

      const { error } = await supabase.from('diversity_demographics').upsert(
        {
          user_id: userId,
          company_id: caller.company_id,
          gender_identity: report.gender_identity,
          sexual_orientation: report.sexual_orientation,
          race_ethnicity: report.race_ethnicity,
          is_pcd: report.is_pcd,
          pcd_type: report.pcd_type,
          consented_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my_diversity_report', userId] });
      queryClient.invalidateQueries({ queryKey: ['diversity_metrics'] });
    },
  });

  return {
    myReport: data ?? null,
    loading: isLoading,
    submitReport: submitMutation.mutateAsync,
  };
}
