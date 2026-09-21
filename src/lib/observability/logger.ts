// ==============================================================================
// LOGGER ESTRUTURADO CORPORATIVO (OBSERVABILIDADE & RASTREABILIDADE)
// ==============================================================================

import { LogLevel, StructuredLog } from '../../types/rh';
import { captureError, setSentryContext } from './sentry';

class StructuredLogger {
  private currentTenantId?: string;
  private currentUserId?: string;
  private appEnvironment: string = (import.meta as any).env?.MODE || 'production';

  public setContext(tenantId?: string, userId?: string) {
    this.currentTenantId = tenantId;
    this.currentUserId = userId;
    setSentryContext(userId, tenantId);
  }

  private generateTraceId(): string {
    return 'trc_' + Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
  }

  private formatAndEmit(level: LogLevel, message: string, context?: string, metadata?: Record<string, any>, error?: Error, durationMs?: number) {
    const logEntry: StructuredLog = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: context || 'CoreRH',
      traceId: this.generateTraceId(),
      tenantId: this.currentTenantId,
      userId: this.currentUserId,
      durationMs,
      metadata,
      ...(error && {
        error: {
          name: error.name,
          message: error.message,
          stack: error.stack,
        }
      }),
    };

    // Emissão estruturada em formato JSON para ingestão por CloudWatch, Datadog ou Grafana Loki
    if (level === 'error' || level === 'fatal') {
      // ErrorBoundary/APM ja reportam com contexto proprio; aqui cobre o restante dos logger.error
      if (context !== 'ErrorBoundary' && context !== 'APM_Capture') captureError(error ?? new Error(message), { context, ...metadata });
      console.error(`[${logEntry.timestamp}] [${level.toUpperCase()}] [${logEntry.context}] ${message}`, logEntry);
    } else if (level === 'warn') {
      console.warn(`[${logEntry.timestamp}] [WARN] [${logEntry.context}] ${message}`, logEntry);
    } else {
      console.log(`[${logEntry.timestamp}] [${level.toUpperCase()}] [${logEntry.context}] ${message}`, logEntry);
    }

    return logEntry;
  }

  public info(message: string, context?: string, metadata?: Record<string, any>) {
    return this.formatAndEmit('info', message, context, metadata);
  }

  public warn(message: string, context?: string, metadata?: Record<string, any>) {
    return this.formatAndEmit('warn', message, context, metadata);
  }

  public error(message: string, error?: Error, context?: string, metadata?: Record<string, any>) {
    return this.formatAndEmit('error', message, context, metadata, error);
  }

  public performance(action: string, durationMs: number, context: string = 'Performance', metadata?: Record<string, any>) {
    return this.formatAndEmit('info', `Execução de ${action} concluída em ${durationMs.toFixed(2)}ms`, context, metadata, undefined, durationMs);
  }
}

export const logger = new StructuredLogger();
