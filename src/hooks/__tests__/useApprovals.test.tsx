import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useApprovals } from '../useApprovals';
import { supabase } from '../../lib/supabaseClient';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useApprovals Hook with React Query', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve buscar solicitações de ajuste com useQuery', async () => {
    const mockData = [
      {
        id: 'adj-test-1',
        user_id: 'user-01',
        target_date: '2026-08-20',
        target_time: '18:00',
        adjustment_type: 'ESQUECIMENTO_PONTO',
        status: 'PENDING',
        justificativa: 'Esqueci de bater ponto.',
        created_at: new Date().toISOString(),
        profiles: {
          full_name: 'Beatriz Lima',
          cargo: 'UX/UI Designer',
          departamento: 'Produto & Design',
        },
      },
    ];

    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: mockData,
          error: null,
        }),
      }),
    } as any);

    const { result } = renderHook(() => useApprovals(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.adjustments.length).toBe(1);
    expect(result.current.adjustments[0].userName).toBe('Beatriz Lima');
  });

  it('deve retornar o erro real em vez de mascarar com dado fake quando a busca falhar', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Could not embed because more than one relationship was found' },
        }),
      }),
    } as any);

    const { result } = renderHook(() => useApprovals(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.adjustments).toEqual([]);
    expect(result.current.error).toBe('Could not embed because more than one relationship was found');
  });

  it('deve atualizar o status com sucesso e retornar true', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: [
            {
              id: 'adj-001',
              user_id: 'usr-colab-101',
              adjustment_type: 'ESQUECIMENTO_PONTO',
              status: 'PENDING',
              target_date: '2026-08-12',
              justificativa: 'Teste',
              created_at: new Date().toISOString(),
            },
          ],
          error: null,
        }),
      }),
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ data: null, error: null }),
      }),
    } as any);

    const { result } = renderHook(() => useApprovals(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let success = false;
    await act(async () => {
      success = await result.current.updateStatus('adj-001', 'APPROVED', 'reviewer-1', 'Aprovado!');
    });

    expect(success).toBe(true);

    await waitFor(() => {
      expect(result.current.adjustments[0].status).toBe('APPROVED');
      expect(result.current.adjustments[0].review_comment).toBe('Aprovado!');
    });
  });

  it('deve retornar false em caso de erro no updateStatus (sem silenciar falhas)', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: [
            {
              id: 'adj-001',
              user_id: 'usr-colab-101',
              adjustment_type: 'ESQUECIMENTO_PONTO',
              status: 'PENDING',
              target_date: '2026-08-12',
              justificativa: 'Teste',
              created_at: new Date().toISOString(),
            },
          ],
          error: null,
        }),
      }),
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'Erro ao atualizar no banco' },
        }),
      }),
    } as any);

    const { result } = renderHook(() => useApprovals(), { wrapper: createWrapper() });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let success = true;
    await act(async () => {
      success = await result.current.updateStatus('adj-001', 'APPROVED', 'reviewer-1');
    });

    expect(success).toBe(false);
  });
});
