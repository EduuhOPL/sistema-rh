import React from 'react';
import { captureError } from '../lib/observability/sentry';
import { logger } from '../lib/observability/logger';

interface State {
  hasError: boolean;
  traceId: string | null;
}

/**
 * Ultima rede de seguranca da interface: um erro de renderizacao nao derruba a tela em
 * branco nem mostra stack trace ao usuario. O detalhe vai para o log/Sentry.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, traceId: null };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    const entry = logger.error(`Erro de renderizacao: ${error.message}`, error, 'ErrorBoundary', {
      componentStack: info.componentStack,
    });
    captureError(error, { componentStack: info.componentStack, traceId: entry.traceId });
    this.setState({ traceId: entry.traceId });
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-app-bg p-4 font-sans text-ink">
        <div className="w-full max-w-md space-y-3 rounded-xl border border-line bg-app-surface p-8 text-center shadow-sm">
          <h1 className="text-base font-bold">Algo deu errado</h1>
          <p className="text-sm text-ink-muted">
            Não foi possível exibir esta tela. Recarregue a página; se o problema continuar, informe o código abaixo ao suporte.
          </p>
          {this.state.traceId && <p className="select-all font-mono text-xs text-ink-muted">Código: {this.state.traceId}</p>}
          <button
            onClick={() => window.location.reload()}
            className="rounded bg-accent px-4 py-2 text-sm font-bold text-white hover:bg-accent-hover"
          >
            Recarregar
          </button>
        </div>
      </div>
    );
  }
}
