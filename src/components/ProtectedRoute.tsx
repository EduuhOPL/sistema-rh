import React from 'react';
import { useAuth, UserRole } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  onAccessDenied?: () => void;
}

/**
 * Componente Wrapper para Proteção de Rotas com base em Roles (RBAC)
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#e4e5e6] flex flex-col items-center justify-center text-slate-700 font-sans">
        <svg className="animate-spin h-8 w-8 text-[#20a8d8] mb-3" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
        <p className="text-xs font-bold">Verificando permissões de acesso...</p>
      </div>
    );
  }

  // Se não estiver autenticado
  if (!profile) {
    return (
      <div className="min-h-screen bg-[#e4e5e6] flex flex-col items-center justify-center p-4 text-center font-sans">
        <div className="bg-white border border-slate-200 p-8 rounded max-w-md w-full shadow-sm space-y-4 text-slate-800">
          <div className="w-12 h-12 rounded bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-800">Acesso Não Autorizado</h2>
          <p className="text-xs text-slate-500">Você precisa estar logado para acessar esta página.</p>
        </div>
      </div>
    );
  }

  // Verifica se o papel do usuário logado está incluído na permissão da rota
  const isAllowed = allowedRoles.includes(profile.role);

  if (!isAllowed) {
    return (
      <div className="min-h-screen bg-[#e4e5e6] flex flex-col items-center justify-center p-4 text-center font-sans">
        <div className="bg-white border border-slate-200 p-8 rounded max-w-md w-full shadow-sm space-y-4 text-slate-800">
          <div className="w-12 h-12 rounded bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-lg font-bold text-slate-800">Acesso Restrito ao Perfil</h2>
          <p className="text-xs text-slate-500">
            Seu perfil atual (<span className="font-bold text-[#20a8d8]">{profile.role}</span>) não possui permissão para acessar este módulo.
          </p>
          <div className="pt-2">
            <span className="text-[11px] text-slate-400">
              Colaboradores possuem acesso exclusivo às telas de /ponto e /espelho.
            </span>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

