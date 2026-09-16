import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { queryClient } from '../lib/queryClient';
import { logAuditEvent } from '../lib/audit/logAuditEvent';

// ==============================================================================
// TIPOS E INTERFACES DE AUTENTICAÇÃO E RBAC
// ==============================================================================

export type UserRole = 'COLABORADOR' | 'GESTOR' | 'RH_ADMIN';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  cargo: string;
  departamento: string;
  gestorId?: string | null;
  avatarUrl?: string;
  isPlatformOwner?: boolean;
  companyId?: string;
}

export interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Carrega a sessão inicial real do Supabase Auth (sem fallback local/demo)
  useEffect(() => {
    const initializeAuth = async () => {
      if (isSupabaseConfigured) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            setUser(session.user);
            await fetchProfile(session.user.id, session.user.email);
          }
        } catch (err) {
          console.error('Erro ao conectar ao Supabase Auth:', err);
          setUser(null);
          setProfile(null);
        }
      }
      setLoading(false);
    };

    initializeAuth();

    // Escuta mudanças de autenticação no Supabase
    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        // Limpa o cache do React Query a cada mudança de sessão: sem isso,
        // resultados de uma sessao anterior (outro usuario/empresa) ficam
        // presos em cache e vazam para a sessao seguinte.
        queryClient.clear();

        if (session?.user) {
          setUser(session.user);
          await fetchProfile(session.user.id, session.user.email);
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    }
  }, []);

  // Busca perfil na tabela 'public.profiles' do Supabase. Se o perfil não
  // existir, o acesso é bloqueado — nunca inferimos papel/dados por fallback.
  const fetchProfile = async (userId: string, _email?: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) {
        console.error('Perfil de usuário não encontrado no Supabase:', error);
        setProfile(null);
        setUser(null);
        return;
      }

      setProfile({
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        role: (data.role as UserRole) || 'COLABORADOR',
        cargo: data.cargo,
        departamento: data.departamento,
        gestorId: data.gestor_id,
        isPlatformOwner: Boolean(data.is_platform_owner),
        companyId: data.company_id,
      });
    } catch (err) {
      console.error('Erro ao buscar profile no banco:', err);
      setProfile(null);
      setUser(null);
    }
  };

  // Login via E-mail e Senha no Supabase Auth — único caminho de acesso
  const signIn = async (email: string, pass: string): Promise<{ error: string | null }> => {
    if (!isSupabaseConfigured) {
      return {
        error: 'Serviço de autenticação não configurado. Contate o administrador do sistema.',
      };
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: pass,
      });

      if (error || !data?.user) {
        setLoading(false);
        return { error: error?.message || 'Falha de autenticação. Não foi possível validar as credenciais informadas.' };
      }

      setUser(data.user);
      await fetchProfile(data.user.id, data.user.email);
      setLoading(false);
      logAuditEvent({
        actorId: data.user.id,
        actorEmail: data.user.email || email,
        actionType: 'LOGIN',
        targetResource: 'Autenticação Supabase Auth',
        details: 'Login bem-sucedido via e-mail e senha.',
      });
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err?.message || 'Não foi possível conectar ao serviço de autenticação.' };
    }
  };

  // Logout
  const signOut = async () => {
    setLoading(true);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    queryClient.clear();
    setUser(null);
    setProfile(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Hook Customizado useAuth
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
