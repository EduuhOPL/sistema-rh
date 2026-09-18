import { useQuery } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { getClosedVacationCycle } from '../vacation/clt';
import { BusinessRuleAlertEngine, BusinessRuleAlert, EmployeeRiskProfile } from '../../services/businessRuleAlertEngine';

function daysUntil(dateISO: string, today: Date): number {
  const target = new Date(dateISO + 'T00:00:00Z');
  return Math.floor((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

async function fetchBusinessRuleAlerts(): Promise<BusinessRuleAlert[]> {
  if (!isSupabaseConfigured) return [];

  const { data: profiles, error } = await supabase
    .from('profiles_detail')
    .select('id, full_name, cargo, departamento, base_salary, data_admissao')
    .eq('is_active', true)
    .eq('is_platform_owner', false);
  if (error) throw error;

  const activeProfiles = profiles ?? [];
  if (activeProfiles.length === 0) return [];
  const employeeIds = activeProfiles.map((p: any) => p.id);

  // Última avaliação de desempenho por colaborador (score_performance 1-5)
  const { data: evaluations } = await supabase
    .from('evaluations')
    .select('evaluated_id, score_performance, created_at')
    .in('evaluated_id', employeeIds)
    .order('created_at', { ascending: false });
  const latestScoreByEmployee = new Map<string, number>();
  for (const row of (evaluations ?? []) as any[]) {
    if (!latestScoreByEmployee.has(row.evaluated_id)) {
      latestScoreByEmployee.set(row.evaluated_id, Number(row.score_performance));
    }
  }

  // Atrasos/atestados aprovados no mês corrente
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
  const { data: adjustments } = await supabase
    .from('time_adjustments')
    .select('user_id, adjustment_type, target_date')
    .in('user_id', employeeIds)
    .eq('status', 'APPROVED')
    .gte('target_date', monthStart);
  const atrasosByEmployee = new Map<string, number>();
  const atestadosByEmployee = new Map<string, number>();
  for (const row of (adjustments ?? []) as any[]) {
    if (row.adjustment_type === 'ESQUECIMENTO_PONTO') {
      atrasosByEmployee.set(row.user_id, (atrasosByEmployee.get(row.user_id) ?? 0) + 1);
    } else if (row.adjustment_type === 'ATESTADO_MEDICO') {
      atestadosByEmployee.set(row.user_id, (atestadosByEmployee.get(row.user_id) ?? 0) + 1);
    }
  }

  // Média salarial por cargo (para disparidade salarial)
  const salariesByCargo = new Map<string, number[]>();
  for (const p of activeProfiles as any[]) {
    const salary = Number(p.base_salary) || 0;
    if (salary <= 0) continue;
    const list = salariesByCargo.get(p.cargo) ?? [];
    list.push(salary);
    salariesByCargo.set(p.cargo, list);
  }
  const avgSalaryByCargo = new Map<string, number>();
  salariesByCargo.forEach((salaries, cargo) => {
    avgSalaryByCargo.set(cargo, salaries.reduce((a, b) => a + b, 0) / salaries.length);
  });

  const riskProfiles: EmployeeRiskProfile[] = activeProfiles.map((p: any) => {
    const closedCycle = p.data_admissao ? getClosedVacationCycle(p.data_admissao) : null;
    const diasParaVencer = closedCycle ? daysUntil(closedCycle.concessivoEnd, now) : 9999;

    return {
      id: p.id,
      nome: p.full_name,
      departamento: p.departamento || 'Geral',
      cargo: p.cargo || 'Colaborador',
      // Sem fonte real de horas extras nem histórico de promoção/reajuste
      // no schema atual — mantidos em 0 para nunca disparar essas 2 regras
      // com dado fabricado, em vez de inventar um número plausível.
      horasExtrasUltimoMes: 0,
      mesesSemPromocaoOuReajuste: 0,
      notaAvaliacaoPerformance: latestScoreByEmployee.get(p.id) ?? 5,
      diasParaVencerPeriodoConcessivoFerias: diasParaVencer,
      totalAtrasosNoMes: atrasosByEmployee.get(p.id) ?? 0,
      totalAtestadosNoMes: atestadosByEmployee.get(p.id) ?? 0,
      salarioAtual: Number(p.base_salary) || 0,
      mediaSalarialCargo: avgSalaryByCargo.get(p.cargo) ?? (Number(p.base_salary) || 0),
    };
  });

  return BusinessRuleAlertEngine.evaluateCompanyHeadcount(riskProfiles);
}

export function useBusinessRuleAlerts() {
  const { data, isLoading } = useQuery<BusinessRuleAlert[]>({
    queryKey: ['business-rule-alerts'],
    queryFn: fetchBusinessRuleAlerts,
  });

  return { alerts: data ?? [], loading: isLoading };
}
