import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { fetchAllRows } from '../../lib/supabasePaging';
import { BIDataWarehouseService, DataWarehouseDataset } from '../../services/biDataWarehouseService';

export interface DepartmentBenchmark {
  id: string;
  name: string;
  headcount: number;
  avgSalary: number;
  lmsCompletionRate: number;
  avgClimateScore: number | null;
  climateResponses: number;
}

interface RawProfile {
  id: string;
  departamento: string;
  base_salary: number;
  data_admissao: string;
}

async function fetchDepartmentBenchmarks(): Promise<DepartmentBenchmark[]> {
  if (!isSupabaseConfigured) return [];

  const profiles = await fetchAllRows<any>((from, to) =>
    supabase
      .from('profiles_detail')
      .select('id, departamento, base_salary, data_admissao')
      .eq('is_active', true)
      .eq('is_platform_owner', false)
      .order('id')
      .range(from, to),
  );

  const activeProfiles = (profiles ?? []) as RawProfile[];
  if (activeProfiles.length === 0) return [];

  const employeeIds = activeProfiles.map((p) => p.id);

  const employeeIdSet = new Set(employeeIds);
  const trainings = await fetchAllRows<any>((from, to) =>
    supabase
      .from('user_trainings')
      .select('id, user_id, status')
      .eq('status', 'COMPLETED')
      .order('id')
      .range(from, to),
  );

  const usersWithCompletedTraining = new Set(
    trainings.map((t: any) => t.user_id).filter((id: string) => employeeIdSet.has(id)),
  );

  const { data: climateRows, error: climateError } = await supabase
    .from('climate_surveys')
    .select('department, enps_score');
  if (climateError) throw climateError;

  const deptMap = new Map<string, { headcount: number; salarySum: number; completedCount: number }>();
  for (const p of activeProfiles) {
    const dept = p.departamento || 'Geral';
    const entry = deptMap.get(dept) ?? { headcount: 0, salarySum: 0, completedCount: 0 };
    entry.headcount += 1;
    entry.salarySum += Number(p.base_salary) || 0;
    if (usersWithCompletedTraining.has(p.id)) entry.completedCount += 1;
    deptMap.set(dept, entry);
  }

  const climateByDept = new Map<string, { sum: number; count: number }>();
  for (const row of (climateRows ?? []) as any[]) {
    const dept = row.department || 'Geral';
    const entry = climateByDept.get(dept) ?? { sum: 0, count: 0 };
    entry.sum += Number(row.enps_score) || 0;
    entry.count += 1;
    climateByDept.set(dept, entry);
  }

  return Array.from(deptMap.entries())
    .map(([name, { headcount, salarySum, completedCount }]) => {
      const climate = climateByDept.get(name);
      return {
        id: name,
        name,
        headcount,
        avgSalary: headcount > 0 ? Math.round(salarySum / headcount) : 0,
        lmsCompletionRate: headcount > 0 ? Number(((completedCount / headcount) * 100).toFixed(1)) : 0,
        avgClimateScore: climate && climate.count > 0 ? Number((climate.sum / climate.count).toFixed(1)) : null,
        climateResponses: climate?.count ?? 0,
      };
    })
    .sort((a, b) => b.headcount - a.headcount);
}

export function useDepartmentBenchmarks() {
  const { data, isLoading } = useQuery<DepartmentBenchmark[]>({
    queryKey: ['department-benchmarks'],
    queryFn: fetchDepartmentBenchmarks,
  });
  return { departments: data ?? [], loading: isLoading };
}

async function fetchDataWarehouseDataset(): Promise<DataWarehouseDataset> {
  const empty: DataWarehouseDataset = {
    generatedAt: new Date().toISOString(),
    anonymizationSaltVersion: 'v4.2-SHA256-SALTED',
    lgpdComplianceHash: 'LGPD-ANON-VALIDATED-7F9B2C',
    totalRecords: 0,
    dimensao_departamentos: [],
    fatos_colaboradores: [],
    fatos_clima: [],
  };
  if (!isSupabaseConfigured) return empty;

  const profiles = await fetchAllRows<any>((from, to) =>
    supabase
      .from('profiles_detail')
      .select('id, departamento, base_salary, data_admissao')
      .eq('is_active', true)
      .eq('is_platform_owner', false)
      .order('id')
      .range(from, to),
  );

  const { data: climateRows, error: climateError } = await supabase
    .from('climate_surveys')
    .select('department, enps_score, mood_type');
  if (climateError) throw climateError;

  const employees = (profiles ?? []).map((p: any) => ({
    id: p.id,
    departamento: p.departamento || 'Geral',
    baseSalary: Number(p.base_salary) || 0,
    dataAdmissao: p.data_admissao,
  }));

  const climateResponses = (climateRows ?? []).map((c: any) => ({
    department: c.department || 'Geral',
    enpsScore: Number(c.enps_score) || 0,
    moodType: c.mood_type,
  }));

  return BIDataWarehouseService.generateStarSchemaDataset(employees, climateResponses);
}

export function useDataWarehouseExport() {
  const { data, isLoading } = useQuery<DataWarehouseDataset>({
    queryKey: ['data-warehouse-dataset'],
    queryFn: fetchDataWarehouseDataset,
  });
  return { dataset: data ?? null, loading: isLoading };
}
