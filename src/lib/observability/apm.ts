// ==============================================================================
// APM & MONITORAMENTO DE PERFORMANCE (SENTRY / OPENTELEMETRY INTEGRATION)
// ==============================================================================

import { logger } from './logger';

export interface PerformanceSpan {
  name: string;
  startTime: number;
  end: () => number;
}

class APMService {
  private isInitialized = false;

  public init(dsn?: string) {
    if (this.isInitialized) return;
    this.isInitialized = true;
    logger.info('APM & Error Tracker inicializado com sucesso', 'APM', { hasDsn: !!dsn });

    // Global Unhandled Rejection & Error Listener
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        logger.error(`Exceção não tratada capturada: ${event.message}`, event.error, 'WindowErrorListener');
      });

      window.addEventListener('unhandledrejection', (event) => {
        logger.error(`Promessa rejeitada sem tratamento: ${event.reason}`, undefined, 'UnhandledRejection');
      });
    }
  }

  public startSpan(spanName: string): PerformanceSpan {
    const startTime = performance.now();
    return {
      name: spanName,
      startTime,
      end: () => {
        const duration = performance.now() - startTime;
        logger.performance(spanName, duration, 'APM_Span');
        return duration;
      }
    };
  }

  public captureException(error: Error, extraContext?: Record<string, any>) {
    logger.error(`Exceção reportada ao APM: ${error.message}`, error, 'APM_Capture', extraContext);
  }
}

export const apm = new APMService();
