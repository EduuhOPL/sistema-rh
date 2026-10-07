import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { PayrollScreen } from '../PayrollScreen';
import { AuthProvider } from '../../context/AuthContext';
import { supabase } from '../../lib/supabaseClient';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderScreen = () => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <PayrollScreen />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('PayrollScreen Component Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deve renderizar a tela de folha de pagamento e calcular os contracheques dinamicamente com dados do Supabase', async () => {
    const mockProfiles = [
      {
        id: 'user-001',
        full_name: 'Eduardo Souza',
        cpf: '333.444.555-66',
        cargo: 'Engenheiro de Software Sênior',
        departamento: 'Tecnologia da Informação',
        base_salary: 12500.0,
        dependents_count: 1,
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

    renderScreen();

    expect(screen.getByText(/Folha de Pagamento & eSocial/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('Eduardo Souza')).toBeInTheDocument();
    });

    expect(screen.getByText('Engenheiro de Software Sênior')).toBeInTheDocument();
    expect(screen.getByText(/Total Bruto/i)).toBeInTheDocument();
    expect(screen.getByText(/Líquido a Pagar/i)).toBeInTheDocument();
  });

  it('deve exibir mensagem de erro e botão de retry quando houver falha na busca', async () => {
    vi.spyOn(supabase, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: null,
              error: { message: 'Timeout ao conectar com Supabase' },
            }),
          }),
        }),
      }),
    } as any);

    renderScreen();

    await waitFor(() => {
      expect(screen.getByText(/Erro ao carregar colaboradores do Supabase/i)).toBeInTheDocument();
      expect(screen.getByText(/Timeout ao conectar com Supabase/i)).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole('button', { name: /Tentar novamente/i });
    expect(retryBtn).toBeInTheDocument();
  });

  it('deve alternar entre as abas de Resumo, Holerites e eSocial', async () => {
    const mockProfiles = [
      {
        id: 'user-001',
        full_name: 'Eduardo Souza',
        cpf: '333.444.555-66',
        cargo: 'Engenheiro de Software Sênior',
        departamento: 'Tecnologia da Informação',
        base_salary: 12500.0,
        dependents_count: 1,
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

    renderScreen();

    // Aguarda o carregamento dos colaboradores (mock fallback ou supabase)
    await waitFor(() => {
      expect(screen.getByText(/Demonstrativo Consolidado por Colaborador/i)).toBeInTheDocument();
    });

    const holeritesTab = screen.getByRole('button', { name: /Holerites Digitais/i });
    fireEvent.click(holeritesTab);

    expect(screen.getByText(/Selecione o Colaborador/i)).toBeInTheDocument();

    const esocialTab = screen.getByRole('button', { name: /Painel eSocial/i });
    fireEvent.click(esocialTab);

    expect(screen.getByText(/Transmissão de Eventos Periódicos do eSocial/i)).toBeInTheDocument();
  });
});
