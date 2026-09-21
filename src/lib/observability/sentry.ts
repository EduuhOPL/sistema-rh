// ==============================================================================
// SENTRY (rastreamento de erros em producao)
// - So ativa com VITE_SENTRY_DSN. Sem DSN nada e enviado (e o sistema avisa isso).
// - Carregado sob demanda (import dinamico): nao pesa no bundle inicial.
// - LGPD: sem dados pessoais por padrao (sem e-mail, IP, cookies, corpo de requisicao).
// ==============================================================================

type SentryModule = typeof import('@sentry/react');

let sentryPromise: Promise<SentryModule> | null = null;

/** Remove dados pessoais/sensiveis de um evento antes de sair do navegador. */
export function scrubEvent<T>(input: T): T {
  const event = input as any;
  if (event.user) event.user = { id: event.user.id };
  if (event.request) {
    delete event.request.cookies;
    delete event.request.headers;
    delete event.request.data;
    if (typeof event.request.url === 'string') event.request.url = event.request.url.split(/[?#]/)[0];
  }
  return event as T;
}

export function isSentryConfigured(): boolean {
  return Boolean((import.meta as any).env?.VITE_SENTRY_DSN);
}

export function initSentry(): boolean {
  const env = (import.meta as any).env ?? {};
  if (!env.VITE_SENTRY_DSN || sentryPromise) return Boolean(sentryPromise);

  sentryPromise = import('@sentry/react').then((Sentry) => {
    Sentry.init({
      dsn: env.VITE_SENTRY_DSN,
      environment: env.VITE_APP_ENV || env.MODE || 'production',
      release: env.VITE_APP_VERSION,
      sendDefaultPii: false,
      tracesSampleRate: Number(env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.05),
      beforeSend: (event) => scrubEvent(event as any) as any,
      beforeBreadcrumb: (crumb) => (crumb.category === 'console' ? null : crumb),
    });
    return Sentry;
  });
  return true;
}

export function captureError(error: unknown, context?: Record<string, unknown>): void {
  if (!sentryPromise) return;
  sentryPromise.then((Sentry) => Sentry.captureException(error, { extra: context })).catch(() => undefined);
}

/** Identifica a sessao so por id do usuario e da empresa (nunca e-mail/nome). */
export function setSentryContext(userId?: string, tenantId?: string): void {
  if (!sentryPromise) return;
  sentryPromise
    .then((Sentry) => {
      Sentry.setUser(userId ? { id: userId } : null);
      Sentry.setTag('tenant_id', tenantId ?? 'none');
    })
    .catch(() => undefined);
}
