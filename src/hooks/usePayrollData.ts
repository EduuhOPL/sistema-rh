import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { PayrollCalculationInput } from '../services/payrollCalculationService';

export function usePayrollData() {
  const [employees, setEmployees] = useState<PayrollCalculationInput[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPayrollEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (!isSupabaseConfigured) {
      setEmployees([]);
      setLoading(false);
      return;
    }

    const { data, error: queryError } = await supabase
      .from('profiles_detail')
      .select('*')
      .eq('is_active', true)
      .eq('is_platform_owner', false)
      .order('full_name', { ascending: true });

    if (queryError) {
      setError(queryError.message);
      setEmployees([]);
      setLoading(false);
      return;
    }

    const mappedEmployees: PayrollCalculationInput[] = (data ?? []).map((p: any) => {
      const rawSalary = Number(p.base_salary);
      const baseSalary = !isNaN(rawSalary) && rawSalary > 0 ? rawSalary : 0;

      const rawDependents = Number(p.dependents_count);
      const dependentsCount = !isNaN(rawDependents) && rawDependents >= 0 ? rawDependents : 0;

      return {
        userId: p.id,
        employeeName: p.full_name || 'Colaborador',
        cpf: p.cpf || '000.000.000-00',
        cargo: p.cargo || 'Colaborador',
        departamento: p.departamento || 'Geral',
        baseSalary,
        dependentsCount,
        overtimeHours50: 0,
        overtimeHours100: 0,
        nightShiftHours: 0,
        unjustifiedAbsencesDays: 0,
        customBonus: 0,
        medicalDeduction: 0,
        transportVoucherOptIn: false,
      };
    });

    setEmployees(mappedEmployees);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchPayrollEmployees();
  }, [fetchPayrollEmployees]);

  return {
    employees,
    loading,
    error,
    refetch: fetchPayrollEmployees,
  };
}
