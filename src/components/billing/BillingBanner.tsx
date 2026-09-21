import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { billingBanner } from '../../lib/billing/subscriptionState';

/** Faixa no topo do app: fim do teste gratis ou pagamento em atraso (dentro da carencia). */
export const BillingBanner: React.FC = () => {
  const { subscription, profile } = useAuth();
  const info = billingBanner(subscription);
  if (!info) return null;

  const tone = info.tone === 'warning' ? 'bg-amber-50 text-amber-900 border-amber-300' : 'bg-accent-soft text-ink border-accent/30';
  return (
    <div className={`border-b px-4 py-2 text-xs font-semibold ${tone}`} role="status">
      {info.message}
      {profile?.role === 'RH_ADMIN' && <> Veja detalhes em Governança → Minha assinatura.</>}
    </div>
  );
};
