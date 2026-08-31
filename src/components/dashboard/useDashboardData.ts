import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';

export interface DepartmentHeadcount {
  dept: string;
  count: number;
}

export interface RecentHire {
  id: string;
  fullName: string;
  cargo: string;
  dataAdmissao: string;
}

export interface DashboardStats {
  headcountActive: number;
  presentToday: number;
  punchesToday: number;
  departmentBreakdown: DepartmentHeadcount[];
  recentHires: RecentHire[];
}

const EMPTY_STATS: DashboardStats = {
  headcountActive: 0,
  presentToday: 0,
  punchesToday: 0,
  departmentBreakdown: [],
  recentHires: [],
};

async function fetchDashboardStats(): Promise<DashboardStats> {
  if (!isSupabaseConfigured) {
    return EMPTY_STATS;
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [profilesResult, todayLogsResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name, cargo, departamento, data_admissao').eq('is_active', true),
    supabase.from('time_logs').select('user_id').gte('timestamp', startOfDay.toISOString()),
  ]);

  if (profilesResult.error) throw profilesResult.error;
  if (todayLogsResult.error) throw todayLogsResult.error;

  const activeProfiles = profilesResult.data ?? [];
  const todayLogs = todayLogsResult.data ?? [];

  const distinctUsersToday = new Set(todayLogs.map((log: any) => log.user_id));

  const departmentCounts = new Map<string, number>();
  activeProfiles.forEach((p: any) => {
    const dept = p.departamento || 'Geral';
    departmentCounts.set(dept, (departmentCounts.get(dept) || 0) + 1);
  });
  const departmentBreakdown: DepartmentHeadcount[] = Array.from(departmentCounts.entries())
    .map(([dept, count]) => ({ dept, count }))
    .sort((a, b) => b.count - a.count);

  const recentHires: RecentHire[] = [...activeProfiles]
    .sort((a: any, b: any) => new Date(b.data_admissao).getTime() - new Date(a.data_admissao).getTime())
    .slice(0, 5)
    .map((p: any) => ({ id: p.id, fullName: p.full_name, cargo: p.cargo, dataAdmissao: p.data_admissao }));

  return {
    headcountActive: activeProfiles.length,
    presentToday: distinctUsersToday.size,
    punchesToday: todayLogs.length,
    departmentBreakdown,
    recentHires,
  };
}

export function useDashboardData() {
  const { data, isLoading } = useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
  });

  return { stats: data ?? EMPTY_STATS, loading: isLoading };
}
