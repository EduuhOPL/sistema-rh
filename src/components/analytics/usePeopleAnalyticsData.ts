import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';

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

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles_detail')
    .select('id, departamento, base_salary, data_admissao')
    .eq('is_active', true)
    .eq('is_platform_owner', false);
  if (profilesError) throw profilesError;

  const activeProfiles = profiles ?? [];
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

  const employeeIds = activeProfiles.map((p: any) => p.id);
  const { data: logs, error: logsError } = employeeIds.length
    ? await supabase
        .from('time_logs')
        .select('user_id, timestamp, type')
        .in('user_id', employeeIds)
        .gte('timestamp', start.toISOString())
        .lt('timestamp', end.toISOString())
    : { data: [], error: null };
  if (logsError) throw logsError;

  const periodLogs = logs ?? [];
  const totalPunches = periodLogs.length;
  const uniqueUsers = new Set(periodLogs.map((l: any) => l.user_id)).size;

  const byUserDay = new Map<string, { entrada: Date | null; saida: Date | null; weekday: number }>();
  for (const log of periodLogs as any[]) {
    const ts = new Date(log.timestamp);
    const dayKey = `${log.user_id}|${ts.toISOString().slice(0, 10)}`;
    const entry = byUserDay.get(dayKey) ?? { entrada: null, saida: null, weekday: ts.getUTCDay() };
    if (log.type === 'ENTRADA' && (!entry.entrada || ts < entry.entrada)) entry.entrada = ts;
    if (log.type === 'SAIDA' && (!entry.saida || ts > entry.saida)) entry.saida = ts;
    byUserDay.set(dayKey, entry);
  }

  let registeredHours = 0;
  for (const { entrada, saida } of byUserDay.values()) {
    if (entrada && saida && saida > entrada) {
      registeredHours += (saida.getTime() - entrada.getTime()) / (1000 * 60 * 60);
    }
  }

  const weekdayMap = new Map<number, { totalPunches: number; users: Set<string> }>();
  for (const log of periodLogs as any[]) {
    const weekday = new Date(log.timestamp).getUTCDay();
    const entry = weekdayMap.get(weekday) ?? { totalPunches: 0, users: new Set<string>() };
    entry.totalPunches += 1;
    entry.users.add(log.user_id);
    weekdayMap.set(weekday, entry);
  }
  const weekdaySeries: WeekdayTraffic[] = [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const entry = weekdayMap.get(weekday);
    return {
      day: WEEKDAY_LABELS[weekday],
      totalPunches: entry?.totalPunches ?? 0,
      uniqueUsers: entry?.users.size ?? 0,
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
