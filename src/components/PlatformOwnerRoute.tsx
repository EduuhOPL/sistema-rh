import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface PlatformOwnerRouteProps {
  children: React.ReactNode;
}

/**
 * Restringe uma rota ao dono da plataforma (profile.isPlatformOwner).
 * Diferente de ProtectedRoute (baseado em UserRole), essa checagem é sobre
 * quem opera o Grid RH como produto, não sobre papéis dentro de uma empresa cliente.
 */
export const PlatformOwnerRoute: React.FC<PlatformOwnerRouteProps> = ({ children }) => {
  const { profile } = useAuth();

  if (!profile?.isPlatformOwner) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
