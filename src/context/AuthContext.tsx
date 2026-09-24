import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { queryClient } from '../lib/queryClient';
import { logAuditEvent } from '../lib/audit/logAuditEvent';
import { mfaGateState, MfaGateState } from '../lib/security/mfa';
import { logger } from '../lib/observability/logger';
import { SubscriptionStatus } from '../lib/billing/subscriptionState';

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
  /** Empresa de origem do usuario (para o dono da plataforma, companyId e a empresa ativa). */
  homeCompanyId?: string;
}

export interface OwnerCompany {
  id: string;
  nomeFantasia: string;
  isHome: boolean;
}

export interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, pass: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  /** Segundo fator (MFA) exigido de RH_ADMIN antes de entrar no app. */
  mfaState: MfaGateState;
  refreshMfa: () => Promise<void>;
  /** true quando o usuario chegou pelo link de redefinicao de senha e precisa definir a nova senha. */
  recoveryMode: boolean;
  endRecovery: () => void;
  /** Estado da assinatura da empresa (teste gratis, atraso, bloqueio). null enquanto carrega. */
  subscription: SubscriptionStatus | null;
  refreshSubscription: () => Promise<void>;
  ownerCompanies: OwnerCompany[];
  switchCompany: (companyId: string | null) => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [ownerCompanies, setOwnerCompanies] = useState<OwnerCompany[]>([]);
  const [mfaState, setMfaState] = useState<MfaGateState>('OK');
  const [recoveryMode, setRecoveryMode] = useState<boolean>(false);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(null);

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
        if (_event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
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

  // Nivel de garantia da sessao (aal1 = so senha, aal2 = senha + TOTP). Falha fechada:
  // se nao der para consultar, RH_ADMIN cai no desafio em vez de entrar.
  const computeMfaState = async (role: UserRole): Promise<MfaGateState> => {
    if (!isSupabaseConfigured) return 'OK';
    try {
      const [aal, factors] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      return mfaGateState({
        role,
        currentLevel: aal.data?.currentLevel ?? null,
        verifiedFactorCount: factors.data?.totp?.length ?? 0,
      });
    } catch {
      return mfaGateState({ role, currentLevel: null, verifiedFactorCount: 1 });
    }
  };

  // Falha aberta: se nao der para consultar, nao trava a tela (o BANCO ja aplica o bloqueio de verdade).
  const loadSubscription = async (): Promise<SubscriptionStatus | null> => {
    if (!isSupabaseConfigured) return null;
    try {
      const { data, error } = await supabase.rpc('my_subscription_status');
      return error ? null : ((data as SubscriptionStatus | null) ?? null);
    } catch {
      return null;
    }
  };

  // Busca perfil na tabela 'public.profiles' do Supabase. Se o perfil não
  // existir, o acesso é bloqueado — nunca inferimos papel/dados por fallback.
  const fetchProfile = async (userId: string, _email?: string): Promise<'OK' | 'INACTIVE'> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        // Colunas explicitas: CPF/salario nao sao legiveis na tabela base (ver migracao 20260919000002).
        .select('id, email, full_name, role, cargo, departamento, gestor_id, is_platform_owner, company_id, is_active')
        .eq('id', userId)
        .single();

      if (error || !data) {
        console.error('Perfil de usuário não encontrado no Supabase:', error);
        setProfile(null);
        setUser(null);
        return 'OK';
      }

      // Ex-colaborador (ou admissao ainda pendente): o banco ja nega todos os dados; aqui encerramos a sessao.
      if (data.is_active === false && !data.is_platform_owner) {
        await supabase.auth.signOut();
        setProfile(null);
        setUser(null);
        return 'INACTIVE';
      }

      let activeCompanyId: string = data.company_id;
      if (data.is_platform_owner) {
        // Dono da plataforma: a empresa ativa pode ser diferente da de origem.
        const [active, list] = await Promise.all([
          supabase.rpc('current_user_company_id'),
          supabase.rpc('owner_list_companies'),
        ]);
        if (active.data) activeCompanyId = active.data as string;
        setOwnerCompanies(
          ((list.data as any[]) ?? []).map((c) => ({ id: c.id, nomeFantasia: c.nome_fantasia, isHome: c.is_home })),
        );
      } else {
        setOwnerCompanies([]);
      }

      const role = (data.role as UserRole) || 'COLABORADOR';
      setMfaState(await computeMfaState(role));
      setSubscription(await loadSubscription());

      setProfile({
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        role,
        cargo: data.cargo,
        departamento: data.departamento,
        gestorId: data.gestor_id,
        isPlatformOwner: Boolean(data.is_platform_owner),
        companyId: activeCompanyId,
        homeCompanyId: data.company_id,
      });
      logger.setContext(activeCompanyId, data.id);
      return 'OK';
    } catch (err) {
      console.error('Erro ao buscar profile no banco:', err);
      setProfile(null);
      setUser(null);
      return 'OK';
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
      const profileState = await fetchProfile(data.user.id, data.user.email);
      setLoading(false);
      if (profileState === 'INACTIVE') {
        return { error: 'Seu acesso a este sistema foi encerrado. Fale com o RH da sua empresa.' };
      }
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

  // Dono da plataforma: troca a empresa ativa. Toda RLS passa a enxergar a
  // empresa escolhida; o cache e descartado para nao misturar dados de tenants.
  const switchCompany = async (companyId: string | null): Promise<{ error: string | null }> => {
    const { error } = await supabase.rpc('owner_set_active_company', { p_company_id: companyId });
    if (error) return { error: error.message };
    queryClient.clear();
    if (user) await fetchProfile(user.id, user.email);
    return { error: null };
  };

  const refreshSubscription = async () => setSubscription(await loadSubscription());

  const refreshMfa = async () => {
    if (user) await fetchProfile(user.id, user.email);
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
    setMfaState('OK');
    setSubscription(null);
    logger.setContext(undefined, undefined);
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
        mfaState,
        refreshMfa,
        recoveryMode,
        endRecovery: () => setRecoveryMode(false),
        subscription,
        refreshSubscription,
        ownerCompanies,
        switchCompany,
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
