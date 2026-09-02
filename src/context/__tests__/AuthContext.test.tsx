import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuth } from '../AuthContext';
import { supabase } from '../../lib/supabaseClient';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

function mockProfileLookup(profileRow: any) {
  vi.spyOn(supabase, 'from').mockReturnValue({
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({ data: profileRow, error: profileRow ? null : { message: 'not found' } }),
      }),
    }),
  } as any);
}

describe('AuthContext — autenticação real via Supabase', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({ data: { session: null }, error: null } as any);
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    } as any);
  });

  it('deve fazer login com credenciais válidas e carregar o profile real do Supabase', async () => {
    vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValue({
      data: { user: { id: 'user-real-1', email: 'gestor@empresa.com' } },
      error: null,
    } as any);

    mockProfileLookup({
      id: 'user-real-1',
      email: 'gestor@empresa.com',
      full_name: 'Carlos Eduardo Silva',
      role: 'GESTOR',
      cargo: 'Gerente de Engenharia',
      departamento: 'Tecnologia da Informação',
      gestor_id: null,
      is_platform_owner: false,
    });

    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult: { error: string | null } = { error: 'initial' };
    await act(async () => {
      loginResult = await result.current.signIn('gestor@empresa.com', 'senha-real-123');
    });

    expect(loginResult.error).toBeNull();

    await waitFor(() => {
      expect(result.current.profile).not.toBeNull();
      expect(result.current.profile?.role).toBe('GESTOR');
      expect(result.current.profile?.fullName).toBe('Carlos Eduardo Silva');
    });
  });

  it('deve retornar erro e não autenticar quando as credenciais forem inválidas', async () => {
    vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid login credentials' },
    } as any);

    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult: { error: string | null } = { error: null };
    await act(async () => {
      loginResult = await result.current.signIn('desconhecido@empresa.com', 'senha-errada');
    });

    expect(loginResult.error).toBe('Invalid login credentials');
    expect(result.current.profile).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('deve bloquear o acesso se o login do Supabase Auth funcionar mas não houver profile correspondente', async () => {
    vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValue({
      data: { user: { id: 'user-sem-profile', email: 'orfao@empresa.com' } },
      error: null,
    } as any);

    mockProfileLookup(null);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.signIn('orfao@empresa.com', 'senha-real-123');
    });

    await waitFor(() => {
      expect(result.current.profile).toBeNull();
      expect(result.current.user).toBeNull();
    });
  });

  it('deve deslogar e limpar estados de profile e user via signOut', async () => {
    vi.spyOn(supabase.auth, 'signInWithPassword').mockResolvedValue({
      data: { user: { id: 'user-real-1', email: 'colaborador@empresa.com' } },
      error: null,
    } as any);
    mockProfileLookup({
      id: 'user-real-1',
      email: 'colaborador@empresa.com',
      full_name: 'Eduardo Souza',
      role: 'COLABORADOR',
      cargo: 'Engenheiro de Software',
      departamento: 'Tecnologia da Informação',
      gestor_id: null,
      is_platform_owner: false,
    });
    vi.spyOn(supabase.auth, 'signOut').mockResolvedValue({ error: null } as any);

    const { result } = renderHook(() => useAuth(), { wrapper });

    await act(async () => {
      await result.current.signIn('colaborador@empresa.com', 'senha-real-123');
    });

    await waitFor(() => {
      expect(result.current.profile?.fullName).toBe('Eduardo Souza');
    });

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.profile).toBeNull();
    expect(result.current.user).toBeNull();
  });
});
