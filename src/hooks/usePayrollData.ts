import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { PayrollCalculationInput } from '../services/payrollCalculationService';

export const MOCK_PAYROLL_EMPLOYEES: PayrollCalculationInput[] = [
  {
    userId: 'c3333333-3333-3333-3333-333333333333',
    employeeName: 'Eduardo Souza',
    cpf: '333.444.555-66',
    cargo: 'Engenheiro de Software Sênior',
    departamento: 'Tecnologia da Informação',
    baseSalary: 12500.00,
    dependentsCount: 1,
    overtimeHours50: 8,
    overtimeHours100: 0,
    transportVoucherOptIn: false,
  },
  {
    userId: 'c4444444-4444-4444-4444-444444444444',
    employeeName: 'Beatriz Lima',
    cpf: '444.555.666-77',
    cargo: 'UX/UI Designer',
    departamento: 'Produto & Design',
    baseSalary: 8200.00,
    dependentsCount: 0,
    overtimeHours50: 4,
    overtimeHours100: 0,
    transportVoucherOptIn: true,
  },
  {
    userId: 'c5555555-5555-5555-5555-555555555555',
    employeeName: 'Lucas Mendes',
    cpf: '555.666.777-88',
    cargo: 'Analista Financeiro',
    departamento: 'Financeiro',
    baseSalary: 5400.00,
    dependentsCount: 2,
    overtimeHours50: 0,
    overtimeHours100: 6,
    transportVoucherOptIn: true,
  },
];

const DEFAULT_SALARIES_BY_ROLE_OR_ID: Record<string, number> = {
  'c3333333-3333-3333-3333-333333333333': 12500.00,
  'c4444444-4444-4444-4444-444444444444': 8200.00,
  'c5555555-5555-5555-5555-555555555555': 5400.00,
  'a1111111-1111-1111-1111-111111111111': 16000.00,
  'b2222222-2222-2222-2222-222222222222': 14000.00,
};

function getSalaryEstimateByCargoAndRole(cargo?: string, role?: string): number {
  if (!cargo && !role) return 5000.00;
  const cargoLower = (cargo || '').toLowerCase();
  const roleLower = (role || '').toLowerCase();

  if (cargoLower.includes('diretor') || roleLower.includes('admin')) return 16000.00;
  if (cargoLower.includes('gerente') || cargoLower.includes('gestor') || roleLower.includes('gestor')) return 14000.00;
  if (cargoLower.includes('sênior') || cargoLower.includes('senior') || cargoLower.includes('especialista') || cargoLower.includes('tech lead')) return 12500.00;
  if (cargoLower.includes('pleno') || cargoLower.includes('designer') || cargoLower.includes('ux')) return 8200.00;
  if (cargoLower.includes('analista') || cargoLower.includes('júnior') || cargoLower.includes('junior')) return 5400.00;
  if (cargoLower.includes('assistente') || cargoLower.includes('estágio') || cargoLower.includes('estagio')) return 2800.00;

  return 5000.00;
}

export function usePayrollData() {
  const [employees, setEmployees] = useState<PayrollCalculationInput[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPayrollEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (isSupabaseConfigured) {
      try {
        // Seleciona todos os campos existentes em profiles sem falhar caso base_salary ainda não exista na migration remota
        const { data, error: queryError } = await supabase
          .from('profiles')
          .select('*')
          .eq('is_active', true)
          .order('full_name', { ascending: true });

        if (queryError) {
          throw queryError;
        }

        if (data && data.length > 0) {
          const mappedEmployees: PayrollCalculationInput[] = data.map((p: any) => {
            const rawSalary = Number(p.base_salary);
            const baseSalary =
              !isNaN(rawSalary) && rawSalary > 0
                ? rawSalary
                : DEFAULT_SALARIES_BY_ROLE_OR_ID[p.id] || getSalaryEstimateByCargoAndRole(p.cargo, p.role);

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
          return;
        }
      } catch (err: any) {
        console.warn('Aviso ao sincronizar colaboradores para a folha (usando fallback seguro):', err);
        setError(err?.message || 'Falha ao sincronizar colaboradores com o Supabase.');
      }
    }

    // Fallback gracioso para dados locais de demonstração
    setEmployees(MOCK_PAYROLL_EMPLOYEES);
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
