import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { fetchAllRows } from '../../lib/supabasePaging';

export interface DepartmentMetric {
  department: string;
  headcount: number;
  avgSalary: number;
}

export interface AdmissionsTrendPoint {
  month: string;
  admissions: number;
}

export interface WeekdayTraffic {
  day: string;
  totalPunches: number;
  uniqueUsers: number;
}

export interface AttendanceTraffic {
  totalPunches: number;
  uniqueUsers: number;
  registeredHours: number;
  newAdmissions: number;
  attendanceRate: number;
  weekdaySeries: WeekdayTraffic[];
}

export interface PeopleAnalyticsData {
  totalHeadcount: number;
  totalPayroll: number;
  /** true quando o usuario nao pode ver salarios (so RH_ADMIN): os valores de salario nao sao reais. */
  salaryRestricted: boolean;
  departmentData: DepartmentMetric[];
  admissionsTrend: AdmissionsTrendPoint[];
  attendance: AttendanceTraffic;
}

const WEEKDAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const EMPTY_DATA: PeopleAnalyticsData = {
  totalHeadcount: 0,
  totalPayroll: 0,
  salaryRestricted: false,
  departmentData: [],
  admissionsTrend: [],
  attendance: {
    totalPunches: 0,
    uniqueUsers: 0,
    registeredHours: 0,
    newAdmissions: 0,
    attendanceRate: 0,
    weekdaySeries: WEEKDAY_LABELS.slice(1).concat(WEEKDAY_LABELS[0]).map((day) => ({ day, totalPunches: 0, uniqueUsers: 0 })),
  },
};

function monthRange(period: string): { start: Date; end: Date } {
  const [year, month] = period.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  return { start, end };
}

async function fetchPeopleAnalytics(period: string): Promise<PeopleAnalyticsData> {
  if (!isSupabaseConfigured) return EMPTY_DATA;

  const activeProfiles = await fetchAllRows<any>((from, to) =>
    supabase
      .from('profiles_detail')
      .select('id, departamento, base_salary, data_admissao')
      .eq('is_active', true)
      .eq('is_platform_owner', false)
      .order('id')
      .range(from, to),
  );
  const totalHeadcount = activeProfiles.length;

  const deptMap = new Map<string, { headcount: number; salarySum: number }>();
  for (const p of activeProfiles) {
    const dept = p.departamento || 'Geral';
    const entry = deptMap.get(dept) ?? { headcount: 0, salarySum: 0 };
    entry.headcount += 1;
    entry.salarySum += Number(p.base_salary) || 0;
    deptMap.set(dept, entry);
  }
  const departmentData: DepartmentMetric[] = Array.from(deptMap.entries())
    .map(([department, { headcount, salarySum }]) => ({
      department,
      headcount,
      avgSalary: headcount > 0 ? Math.round(salarySum / headcount) : 0,
    }))
    .sort((a, b) => b.headcount - a.headcount);

  const salaryRestricted = activeProfiles.length > 0 && activeProfiles.every((p: any) => p.base_salary == null);
  const totalPayroll = activeProfiles.reduce((acc, p: any) => acc + (Number(p.base_salary) || 0), 0);

  const now = new Date();
  const admissionsTrend: AdmissionsTrendPoint[] = [];
  for (let i = 5; i >= 0; i--) {
    const refDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const monthKey = `${refDate.getUTCFullYear()}-${String(refDate.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = refDate.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' }).replace('.', '');
    const count = activeProfiles.filter((p: any) => (p.data_admissao || '').startsWith(monthKey)).length;
    admissionsTrend.push({ month: label, admissions: count });
  }

  const { start, end } = monthRange(period);
  const newAdmissionsInPeriod = activeProfiles.filter((p: any) => {
    const d = p.data_admissao ? new Date(p.data_admissao) : null;
    return d && d >= start && d < end;
  }).length;

  // Agregacao no banco (a RLS vale): nao baixa batidas para o navegador nem sofre o corte de 1000 linhas
  const { data: att, error: attError } = await supabase.rpc('attendance_summary', {
    p_start: start.toISOString(),
    p_end: end.toISOString(),
  });
  if (attError) throw attError;

  const totalPunches = Number(att?.total_punches ?? 0);
  const uniqueUsers = Number(att?.unique_users ?? 0);
  const registeredHours = Number(att?.registered_hours ?? 0);

  const weekdayMap = new Map<number, { totalPunches: number; users: number }>();
  for (const w of (att?.weekday ?? []) as any[]) {
    weekdayMap.set(Number(w.dow), { totalPunches: Number(w.punches), users: Number(w.users) });
  }
  const weekdaySeries: WeekdayTraffic[] = [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const entry = weekdayMap.get(weekday);
    return {
      day: WEEKDAY_LABELS[weekday],
      totalPunches: entry?.totalPunches ?? 0,
      uniqueUsers: entry?.users ?? 0,
    };
  });

  const attendanceRate = totalHeadcount > 0 ? Number(((uniqueUsers / totalHeadcount) * 100).toFixed(1)) : 0;

  return {
    totalHeadcount,
    totalPayroll,
    salaryRestricted,
    departmentData,
    admissionsTrend,
    attendance: {
      totalPunches,
      uniqueUsers,
      registeredHours: Math.round(registeredHours),
      newAdmissions: newAdmissionsInPeriod,
      attendanceRate,
      weekdaySeries,
    },
  };
}

export function usePeopleAnalyticsData(period: string) {
  const { data, isLoading } = useQuery<PeopleAnalyticsData>({
    queryKey: ['people-analytics', period],
    queryFn: () => fetchPeopleAnalytics(period),
  });

  return { data: data ?? EMPTY_DATA, loading: isLoading };
}
