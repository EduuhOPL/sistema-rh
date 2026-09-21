import React from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { blockedReason } from '../../lib/billing/subscriptionState';

const SUPPORT_EMAIL = (import.meta as any).env?.VITE_SUPPORT_EMAIL as string | undefined;

/** Acesso bloqueado por assinatura (teste vencido, inadimplencia, suspensa ou cancelada). */
export const BillingBlockedScreen: React.FC = () => {
  const { subscription, signOut, profile } = useAuth();
  const isAdmin = profile?.role === 'RH_ADMIN';

  return (
    <div className="flex min-h-screen items-center justify-center bg-app-bg p-4 font-sans text-ink">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-line bg-app-surface p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded bg-crit-soft text-crit">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-base font-bold">Acesso temporariamente bloqueado</h1>
        <p className="text-sm">{blockedReason(subscription?.status ?? 'SUSPENDED')}</p>
        <p className="text-sm text-ink-muted">
          Seus dados estão preservados e nada foi apagado. O acesso volta assim que a assinatura for regularizada.
          {isAdmin
            ? ' Se precisar de uma cópia dos dados da empresa enquanto isso, solicite ao suporte (direito garantido pela LGPD).'
            : ' Fale com o administrador de RH da sua empresa.'}
        </p>
        {SUPPORT_EMAIL && (
          <a href={`mailto:${SUPPORT_EMAIL}`} className="block text-sm font-semibold text-accent underline">
            {SUPPORT_EMAIL}
          </a>
        )}
        <button onClick={() => signOut()} className="w-full rounded bg-accent px-4 py-2.5 text-sm font-bold text-white hover:bg-accent-hover">
          Sair
        </button>
      </div>
    </div>
  );
};
