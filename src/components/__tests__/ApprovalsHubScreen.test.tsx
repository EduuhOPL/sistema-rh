import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApprovalsHubScreen } from '../ApprovalsHubScreen';
import { AuthProvider } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';
import { ToastProvider } from '../ui/ToastProvider';
import { useUIStore } from '../../store/useUIStore';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

// As notificações de "aprovado/recusado/desfeito" agora usam o toast global
// (useUIStore + ToastProvider), o mesmo mecanismo do resto do app — em vez de
// um toast local reimplementado só nesta tela.
const renderScreen = () => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ApprovalsHubScreen />
        <ToastProvider />
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('ApprovalsHubScreen Component', () => {
  beforeEach(() => {
    useUIStore.setState({ notifications: [] });
    vi.spyOn(supabase, 'from').mockImplementation((table: string) => {
      if (table === 'time_adjustments') {
        return {
          select: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'adj-01',
                  user_id: 'user-01',
                  target_date: '2026-08-20',
                  target_time: '09:15',
                  adjustment_type: 'ATESTADO_MEDICO',
                  justificativa: 'Consulta odontológica de urgência com atestado.',
                  status: 'PENDING',
                  created_at: new Date().toISOString(),
                  profiles: {
                    full_name: 'Beatriz Lima',
                    cargo: 'UX/UI Designer',
                    departamento: 'Produto & Design',
                  },
                },
              ],
              error: null,
            }),
          }),
          update: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        } as any;
      }
      return {
        select: vi.fn().mockReturnThis(),
      } as any;
    });
  });

  it('deve renderizar a listagem e os botões tradicionais acessíveis de Aprovar e Recusar', async () => {
    renderScreen();

    expect(screen.getByText('Central de Aprovações')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /Aprovar/i }).length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getAllByRole('button', { name: /Recusar/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('deve permitir desfazer uma ação durante a janela de 5 segundos antes de persistir', async () => {
    renderScreen();

    // Aguarda carregar as solicitações
    const approveBtns = await screen.findAllByRole('button', { name: /Aprovar/i });
    expect(approveBtns.length).toBeGreaterThanOrEqual(1);

    // Clica no botão Aprovar do primeiro item
    fireEvent.click(approveBtns[0]);

    // O banner de desfazer deve aparecer
    const undoBanner = await screen.findByText(/Persistindo em ~5s\.\.\./i);
    expect(undoBanner).toBeInTheDocument();

    const undoBtn = screen.getByRole('button', { name: /Desfazer/i });
    expect(undoBtn).toBeInTheDocument();

    // Clica em Desfazer
    fireEvent.click(undoBtn);

    // Banner de desfazer deve sumir e confirmação de desfeito deve aparecer
    await waitFor(() => {
      expect(screen.queryByText(/Persistindo em ~5s\.\.\./i)).not.toBeInTheDocument();
    });

    expect(screen.getByText(/foi desfeita/i)).toBeInTheDocument();
  });
});
