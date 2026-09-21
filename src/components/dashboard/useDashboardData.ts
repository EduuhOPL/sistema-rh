import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { fetchAllRows } from '../../lib/supabasePaging';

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

  // O dono da plataforma (is_platform_owner) nao e um funcionario rastreavel
  // de nenhuma empresa cliente e nunca deve aparecer em headcount, presenca,
  // admissoes ou qualquer metrica de RH.
  const activeProfiles = await fetchAllRows<any>((from, to) =>
    supabase
      .from('profiles')
      .select('id, full_name, cargo, departamento, data_admissao')
      .eq('is_active', true)
      .eq('is_platform_owner', false)
      .order('id')
      .range(from, to),
  );
  const employeeIds = new Set(activeProfiles.map((p: any) => p.id));

  // Sem .in(...) com todos os ids (estoura o tamanho da URL em empresas grandes); a RLS ja limita a empresa
  const todayLogs = (
    await fetchAllRows<any>((from, to) =>
      supabase
        .from('time_logs')
        .select('id, user_id')
        .gte('timestamp', startOfDay.toISOString())
        .order('id')
        .range(from, to),
    )
  ).filter((log: any) => employeeIds.has(log.user_id));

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
