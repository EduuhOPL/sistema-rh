import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { usePayrollData } from '../usePayrollData';
import { supabase } from '../../lib/supabaseClient';

describe('usePayrollData Hook', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve buscar e mapear colaboradores da tabela profiles com sucesso via Supabase', async () => {
    const mockProfiles = [
      {
        id: 'user-001',
        full_name: 'Mariana Oliveira',
        cpf: '111.222.333-44',
        cargo: 'Diretora de Recursos Humanos',
        departamento: 'Recursos Humanos',
        base_salary: 16000.0,
        dependents_count: 1,
        is_active: true,
      },
      {
        id: 'user-002',
        full_name: 'Carlos Eduardo Silva',
        cpf: '222.333.444-55',
        cargo: 'Gerente de Engenharia',
        departamento: 'Tecnologia da Informação',
        base_salary: 14000.0,
        dependents_count: 2,
        is_active: true,
      },
    ];

    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: mockProfiles,
              error: null,
            }),
          }),
        }),
      }),
    } as any);

    const { result } = renderHook(() => usePayrollData());

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.employees.length).toBe(2);
    expect(result.current.employees[0]).toEqual({
      userId: 'user-001',
      employeeName: 'Mariana Oliveira',
      cpf: '111.222.333-44',
      cargo: 'Diretora de Recursos Humanos',
      departamento: 'Recursos Humanos',
      baseSalary: 16000.0,
      dependentsCount: 1,
      overtimeHours50: 0,
      overtimeHours100: 0,
      nightShiftHours: 0,
      unjustifiedAbsencesDays: 0,
      customBonus: 0,
      medicalDeduction: 0,
      transportVoucherOptIn: false,
    });
  });

  it('deve retornar o erro real em vez de mascarar com dado fake quando a busca falhar', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'Erro de conexão com o banco PostgreSQL' },
            }),
          }),
        }),
      }),
    } as any);

    const { result } = renderHook(() => usePayrollData());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Erro de conexão com o banco PostgreSQL');
    expect(result.current.employees).toEqual([]);
  });

  it('deve zerar o salário base em vez de estimar por cargo quando não configurado', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'user-003',
                  full_name: 'Colaborador Sem Salário',
                  cpf: '000.000.000-00',
                  cargo: 'Diretor Executivo',
                  departamento: 'Geral',
                  base_salary: 0,
                  dependents_count: 0,
                  is_active: true,
                },
              ],
              error: null,
            }),
          }),
        }),
      }),
    } as any);

    const { result } = renderHook(() => usePayrollData());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.employees[0].baseSalary).toBe(0);
  });

  it('deve permitir recarregar os dados via função refetch', async () => {
    let callCount = 0;
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockImplementation(() => {
              callCount++;
              return Promise.resolve({
                data: [
                  {
                    id: `user-${callCount}`,
                    full_name: `Colaborador ${callCount}`,
                    cpf: '000.000.000-00',
                    cargo: 'Analista',
                    departamento: 'Geral',
                    base_salary: 5000,
                    dependents_count: 0,
                    is_active: true,
                  },
                ],
                error: null,
              });
            }),
          }),
        }),
      }),
    } as any);

    const { result } = renderHook(() => usePayrollData());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.employees[0].employeeName).toBe('Colaborador 1');

    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.employees[0].employeeName).toBe('Colaborador 2');
  });
});
