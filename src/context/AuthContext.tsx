import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { queryClient } from '../lib/queryClient';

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
}

export interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<{ error: string | null }>;
  signInAsDemo: (role: UserRole) => void;
  signOut: () => Promise<void>;
}

// Flag segura para identificação de ambiente de desenvolvimento/teste
export const isDevEnvironment: boolean = Boolean(
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV) ||
  (typeof process !== 'undefined' && (process.env?.NODE_ENV === 'development' || process.env?.NODE_ENV === 'test' || process.env?.VITEST))
);

// Perfis MOCK exclusivos para testes rápidos em ambiente de desenvolvimento / MVP
const MOCK_PROFILES: Record<UserRole, UserProfile> = {
  COLABORADOR: {
    id: 'c3333333-3333-3333-3333-333333333333',
    email: 'colaborador1@rh.com',
    fullName: 'Eduardo Souza',
    role: 'COLABORADOR',
    cargo: 'Engenheiro de Software Sênior',
    departamento: 'Tecnologia da Informação',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
  },
  GESTOR: {
    id: 'b2222222-2222-2222-2222-222222222222',
    email: 'gestor@rh.com',
    fullName: 'Carlos Eduardo Silva',
    role: 'GESTOR',
    cargo: 'Gerente de Engenharia',
    departamento: 'Tecnologia da Informação',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
  },
  RH_ADMIN: {
    id: 'a1111111-1111-1111-1111-111111111111',
    email: 'admin@rh.com',
    fullName: 'Mariana Oliveira',
    role: 'RH_ADMIN',
    cargo: 'Diretora de Recursos Humanos',
    departamento: 'Recursos Humanos',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
  },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Carrega a sessão inicial do Supabase ou perfil armazenado no localStorage (apenas em DEV)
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
          if (!isDevEnvironment) {
            setUser(null);
            setProfile(null);
          }
        }
      } else {
        // Fallback apenas em ambiente de desenvolvimento/teste via LocalStorage
        if (isDevEnvironment) {
          const savedProfile = localStorage.getItem('rh_active_profile');
          if (savedProfile) {
            try {
              const parsed = JSON.parse(savedProfile) as UserProfile;
              setProfile(parsed);
              setUser({ id: parsed.id, email: parsed.email });
            } catch (e) {
              console.error('Erro ao restaurar sessão local:', e);
            }
          }
        }
      }
      setLoading(false);
    };

    initializeAuth();

    // Escuta mudanças de autenticação no Supabase
    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        // Limpa o cache do React Query a cada mudança de sessão: sem isso,
        // resultados de uma sessao anterior (ex: atalho demo sem sessao real,
        // ou outro usuario/empresa) ficam presos em cache e vazam para a
        // sessao seguinte.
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

  // Busca perfil na tabela 'public.profiles' do Supabase
  const fetchProfile = async (userId: string, email?: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) {
        if (isDevEnvironment) {
          // Caso a trigger ainda não tenha rodado em ambiente de desenvolvimento, cria um fallback básico
          setProfile({
            id: userId,
            email: email || 'usuario@rh.com',
            fullName: 'Novo Colaborador (Dev)',
            role: 'COLABORADOR',
            cargo: 'Colaborador',
            departamento: 'Geral',
          });
        } else {
          // Em produção, se o profile não for encontrado no banco, não infere papel e bloqueia o acesso
          console.error('Perfil de usuário não encontrado no Supabase (Produção):', error);
          setProfile(null);
          setUser(null);
        }
      } else {
        setProfile({
          id: data.id,
          email: data.email,
          fullName: data.full_name,
          role: (data.role as UserRole) || 'COLABORADOR',
          cargo: data.cargo,
          departamento: data.departamento,
          gestorId: data.gestor_id,
          isPlatformOwner: Boolean(data.is_platform_owner),
        });
      }
    } catch (err) {
      console.error('Erro ao buscar profile no banco:', err);
      if (!isDevEnvironment) {
        setProfile(null);
        setUser(null);
      }
    }
  };

  // Login via E-mail e Senha no Supabase Auth
  const signIn = async (email: string, pass: string): Promise<{ error: string | null }> => {
    setLoading(true);

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password: pass,
        });

        if (!error && data?.user) {
          setUser(data.user);
          await fetchProfile(data.user.id, data.user.email);
          setLoading(false);
          return { error: null };
        }

        // Em produção, NUNCA deduzir papéis por e-mail: retorna erro explícito
        if (!isDevEnvironment) {
          setLoading(false);
          return { error: error?.message || 'Falha de autenticação. Não foi possível validar as credenciais informadas.' };
        }

        // AMBIENTE DE DESENVOLVIMENTO / TESTES:
        // Permite fallback rápido para contas de demonstração conhecidas
        const emailLower = email.toLowerCase().trim();
        let selectedDemo: UserProfile | null = null;
        if (emailLower === 'admin@rh.com' || emailLower.startsWith('admin@')) {
          selectedDemo = MOCK_PROFILES.RH_ADMIN;
        } else if (emailLower === 'gestor@rh.com' || emailLower.startsWith('gestor@')) {
          selectedDemo = MOCK_PROFILES.GESTOR;
        } else if (emailLower === 'colaborador1@rh.com' || emailLower.startsWith('colaborador')) {
          selectedDemo = MOCK_PROFILES.COLABORADOR;
        }

        if (selectedDemo) {
          queryClient.clear();
          setProfile(selectedDemo);
          setUser({ id: selectedDemo.id, email: selectedDemo.email });
          localStorage.setItem('rh_active_profile', JSON.stringify(selectedDemo));
          setLoading(false);
          return { error: null };
        }

        setLoading(false);
        return { error: error?.message || 'Credenciais inválidas.' };
      } catch (err: any) {
        setLoading(false);
        if (!isDevEnvironment) {
          return { error: err?.message || 'Não foi possível conectar ao serviço de autenticação.' };
        }
        return { error: err?.message || 'Erro inesperado no login.' };
      }
    } else {
      // Supabase NÃO configurado
      if (!isDevEnvironment) {
        setLoading(false);
        return {
          error: 'Serviço de autenticação não configurado no ambiente de produção. Contate o administrador do sistema.',
        };
      }

      // Autenticação mock por e-mail exclusiva para ambiente de desenvolvimento local
      await new Promise((resolve) => setTimeout(resolve, 300));
      const emailLower = email.toLowerCase().trim();
      let selectedDemo: UserProfile = MOCK_PROFILES.COLABORADOR;

      if (emailLower === 'gestor@rh.com' || emailLower.startsWith('gestor@')) {
        selectedDemo = MOCK_PROFILES.GESTOR;
      } else if (emailLower === 'admin@rh.com' || emailLower.startsWith('admin@')) {
        selectedDemo = MOCK_PROFILES.RH_ADMIN;
      }

      queryClient.clear();
      setProfile(selectedDemo);
      setUser({ id: selectedDemo.id, email: selectedDemo.email });
      localStorage.setItem('rh_active_profile', JSON.stringify(selectedDemo));
      setLoading(false);
      return { error: null };
    }
  };

  // Login de Demonstração em 1-Clique (apenas em ambiente de desenvolvimento)
  const signInAsDemo = (role: UserRole) => {
    if (!isDevEnvironment) {
      console.warn('Login de demonstração (signInAsDemo) desabilitado em ambiente de produção por segurança.');
      return;
    }
    queryClient.clear();
    const demoProfile = MOCK_PROFILES[role];
    setProfile(demoProfile);
    setUser({ id: demoProfile.id, email: demoProfile.email });
    localStorage.setItem('rh_active_profile', JSON.stringify(demoProfile));
  };

  // Logout
  const signOut = async () => {
    setLoading(true);
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    queryClient.clear();
    localStorage.removeItem('rh_active_profile');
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
        signInAsDemo,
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
