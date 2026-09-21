export interface SubscriptionStatus {
  status: string; // TRIAL | ACTIVE | PAST_DUE | SUSPENDED | CANCELED | NONE
  exempt: boolean;
  blocked: boolean;
  trial_ends_at?: string | null;
  grace_until?: string | null;
  billing_cycle?: string;
  employees?: number;
  monthly_price_cents?: number;
}

/** Dias inteiros ate a data (negativo se ja passou). null se nao ha data. */
export function daysUntil(iso: string | null | undefined, now: Date = new Date()): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000);
}

export interface BannerInfo {
  tone: 'info' | 'warning';
  message: string;
}

/** Aviso exibido no topo do app (so quando ha algo a agir). */
export function billingBanner(sub: SubscriptionStatus | null, now: Date = new Date()): BannerInfo | null {
  if (!sub || sub.exempt || sub.blocked) return null;

  if (sub.status === 'TRIAL') {
    const days = daysUntil(sub.trial_ends_at, now);
    if (days !== null && days <= 7) {
      return { tone: days <= 3 ? 'warning' : 'info', message: `Seu teste grátis termina em ${Math.max(days, 0)} dia(s).` };
    }
  }
  if (sub.status === 'PAST_DUE') {
    const days = daysUntil(sub.grace_until, now);
    return { tone: 'warning', message: `Pagamento em atraso. O acesso será bloqueado em ${Math.max(days ?? 0, 0)} dia(s).` };
  }
  return null;
}

export function blockedReason(status: string): string {
  switch (status) {
    case 'TRIAL': return 'O período de teste grátis terminou.';
    case 'PAST_DUE': return 'O pagamento está em atraso e o prazo de carência acabou.';
    case 'CANCELED': return 'A assinatura foi cancelada.';
    default: return 'A assinatura está suspensa.';
  }
}
