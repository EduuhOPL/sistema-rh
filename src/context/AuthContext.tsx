import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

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
}

export interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<{ error: string | null }>;
  signInAsDemo: (role: UserRole) => void;
  signOut: () => Promise<void>;
}

// Perfils MOCK para testes rápidos em ambiente de desenvolvimento / MVP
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

  // Carrega a sessão inicial do Supabase ou perfil armazenado no localStorage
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
        }
      } else {
        // Fallback de desenvolvimento local via LocalStorage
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
      setLoading(false);
    };

    initializeAuth();

    // Escuta mudanças de autenticação no Supabase
    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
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
        // Caso a trigger ainda não tenha rodado, cria um fallback básico
        setProfile({
          id: userId,
          email: email || 'usuario@rh.com',
          fullName: 'Novo Colaborador',
          role: 'COLABORADOR',
          cargo: 'Colaborador',
          departamento: 'Geral',
        });
      } else {
        setProfile({
          id: data.id,
          email: data.email,
          fullName: data.full_name,
          role: (data.role as UserRole) || 'COLABORADOR',
          cargo: data.cargo,
          departamento: data.departamento,
          gestorId: data.gestor_id,
        });
      }
    } catch (err) {
      console.error('Erro ao buscar profile no banco:', err);
    }
  };

  // Login via E-mail e Senha no Supabase Auth (com fallback gracioso para contas de teste)
  const signIn = async (email: string, pass: string): Promise<{ error: string | null }> => {
    setLoading(true);

    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: pass,
      });

      if (!error) {
        setLoading(false);
        return { error: null };
      }

      // Se der erro no Supabase Auth (ex: conta de teste ainda nao criada no Auth Dashboard),
      // fazemos o fallback automatico para os perfis de teste correspondentes
      let selectedDemo: UserProfile | null = null;
      if (email.includes('admin') || email.includes('rh')) {
        selectedDemo = MOCK_PROFILES.RH_ADMIN;
      } else if (email.includes('gestor')) {
        selectedDemo = MOCK_PROFILES.GESTOR;
      } else if (email.includes('colaborador')) {
        selectedDemo = MOCK_PROFILES.COLABORADOR;
      }

      if (selectedDemo) {
        setProfile(selectedDemo);
        setUser({ id: selectedDemo.id, email: selectedDemo.email });
        localStorage.setItem('rh_active_profile', JSON.stringify(selectedDemo));
        setLoading(false);
        return { error: null };
      }

      setLoading(false);
      return { error: error.message };
    } else {
      // Autenticação mock por e-mail em ambiente local
      await new Promise((resolve) => setTimeout(resolve, 600));
      let selectedDemo: UserProfile = MOCK_PROFILES.COLABORADOR;

      if (email.includes('gestor')) {
        selectedDemo = MOCK_PROFILES.GESTOR;
      } else if (email.includes('admin') || email.includes('rh')) {
        selectedDemo = MOCK_PROFILES.RH_ADMIN;
      }

      setProfile(selectedDemo);
      setUser({ id: selectedDemo.id, email: selectedDemo.email });
      localStorage.setItem('rh_active_profile', JSON.stringify(selectedDemo));
      setLoading(false);
      return { error: null };
    }
  };

  // Login de Demonstração em 1-Clique (Troca de Papel Rápida no MVP)
  const signInAsDemo = (role: UserRole) => {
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
