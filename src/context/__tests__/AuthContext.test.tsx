import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuth, isDevEnvironment } from '../AuthContext';
import { supabase } from '../../lib/supabaseClient';

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
);

describe('AuthContext Security & Role Determination', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('deve realizar login em ambiente DEV e definir o perfil correspondente', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult: { error: string | null } = { error: 'initial' };
    await act(async () => {
      loginResult = await result.current.signIn('gestor@rh.com', 'secret123');
    });

    expect(loginResult.error).toBeNull();

    await waitFor(() => {
      expect(result.current.profile).not.toBeNull();
      expect(result.current.profile?.role).toBe('GESTOR');
      expect(result.current.profile?.fullName).toBe('Carlos Eduardo Silva');
    });
  });

  it('deve permitir login como RH Admin em ambiente DEV', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    let loginResult: { error: string | null } = { error: 'initial' };
    await act(async () => {
      loginResult = await result.current.signIn('admin@rh.com', 'secret123');
    });

    expect(loginResult.error).toBeNull();

    await waitFor(() => {
      expect(result.current.profile).not.toBeNull();
      expect(result.current.profile?.role).toBe('RH_ADMIN');
      expect(result.current.profile?.fullName).toBe('Mariana Oliveira');
    });
  });

  it('deve deslogar e limpar estados de profile e user via signOut', async () => {
    vi.spyOn(supabase.auth, 'signOut').mockResolvedValue({ error: null });

    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.signInAsDemo('COLABORADOR');
    });

    expect(result.current.profile?.fullName).toBe('Eduardo Souza');

    await act(async () => {
      await result.current.signOut();
    });

    expect(result.current.profile).toBeNull();
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('rh_active_profile')).toBeNull();
  });

  it('deve exportar a flag isDevEnvironment como true no ambiente de testes', () => {
    expect(isDevEnvironment).toBe(true);
  });
});
