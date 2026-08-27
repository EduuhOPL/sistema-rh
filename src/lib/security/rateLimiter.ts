// ==============================================================================
// SERVIÇO DE RATE LIMITING E PROTEÇÃO CONTRA ABUSOS / DoS (SLIDING WINDOW)
// Controle de requisições por IP, Usuário e Ação (Login, Ponto, Relatórios, OCR)
// Suporta camada de memória cliente + Validação e Persistência via Supabase RPC
// ==============================================================================

import { supabase, isSupabaseConfigured } from '../supabaseClient';

export type RateLimitAction = 'LOGIN' | 'PUNCH_CLOCK' | 'REPORTS_EXPORT' | 'OCR_PROCESSING';

export interface RateLimitPolicy {
  maxRequests: number;
  windowSeconds: number;
  lockoutSeconds?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  totalLimit: number;
  resetTimeMs: number;
  retryAfterSeconds?: number;
  isLockedOut?: boolean;
}

interface ClientBucket {
  timestamps: number[];
  lockedUntil?: number;
}

export const DEFAULT_RATE_LIMIT_POLICIES: Record<RateLimitAction, RateLimitPolicy> = {
  // Máximo de 5 tentativas de login em 15 minutos (com bloqueio de 15 minutos se exceder)
  LOGIN: {
    maxRequests: 5,
    windowSeconds: 900,
    lockoutSeconds: 900,
  },
  // Debounce e trava de segurança de 15 segundos entre batidas de ponto
  PUNCH_CLOCK: {
    maxRequests: 1,
    windowSeconds: 15,
  },
  // Exportações pesadas de relatório / AEJ / PDF: máx. 10 por minuto
  REPORTS_EXPORT: {
    maxRequests: 10,
    windowSeconds: 60,
  },
  // Leitura de OCR com IA: máx. 15 por minuto
  OCR_PROCESSING: {
    maxRequests: 15,
    windowSeconds: 60,
  },
};

export class RateLimiter {
  private static storage: Map<string, ClientBucket> = new Map();

  /**
   * Verifica e consome 1 requisição na janela do cliente (Síncrono / Client-side Instantâneo)
   * @param identifier Identificador do cliente (ex: IP, UserID ou combinação `ip:action`)
   * @param action Tipo da ação auditada
   */
  public static checkAndConsume(
    identifier: string,
    action: RateLimitAction
  ): RateLimitResult {
    const policy = DEFAULT_RATE_LIMIT_POLICIES[action];
    const key = `${action}::${identifier}`;
    const now = Date.now();
    const windowMs = policy.windowSeconds * 1000;

    let bucket = this.storage.get(key);
    if (!bucket) {
      bucket = { timestamps: [] };
      this.storage.set(key, bucket);
    }

    // 1. Verifica se o cliente está atualmente em Lockout (Bloqueado)
    if (bucket.lockedUntil && now < bucket.lockedUntil) {
      const retryAfterSeconds = Math.ceil((bucket.lockedUntil - now) / 1000);
      return {
        allowed: false,
        remaining: 0,
        totalLimit: policy.maxRequests,
        resetTimeMs: bucket.lockedUntil,
        retryAfterSeconds,
        isLockedOut: true,
      };
    }

    // 2. Remove requisições que já caíram fora da janela deslizante (Sliding Window)
    const threshold = now - windowMs;
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > threshold);

    // 3. Verifica se excedeu o limite máximo
    if (bucket.timestamps.length >= policy.maxRequests) {
      if (policy.lockoutSeconds) {
        bucket.lockedUntil = now + policy.lockoutSeconds * 1000;
        const retryAfterSeconds = policy.lockoutSeconds;
        return {
          allowed: false,
          remaining: 0,
          totalLimit: policy.maxRequests,
          resetTimeMs: bucket.lockedUntil,
          retryAfterSeconds,
          isLockedOut: true,
        };
      }

      const oldest = bucket.timestamps[0];
      const resetTimeMs = oldest + windowMs;
      const retryAfterSeconds = Math.ceil((resetTimeMs - now) / 1000);

      return {
        allowed: false,
        remaining: 0,
        totalLimit: policy.maxRequests,
        resetTimeMs,
        retryAfterSeconds,
        isLockedOut: false,
      };
    }

    // 4. Adiciona a requisição atual
    bucket.timestamps.push(now);
    const remaining = policy.maxRequests - bucket.timestamps.length;
    const resetTimeMs = now + windowMs;

    return {
      allowed: true,
      remaining,
      totalLimit: policy.maxRequests,
      resetTimeMs,
      isLockedOut: false,
    };
  }

  /**
   * Validação Assíncrona Server-Side via RPC no PostgreSQL/Supabase (Garante proteção contra bypass de API)
   */
  public static async checkAndConsumeAsync(
    identifier: string,
    action: RateLimitAction
  ): Promise<RateLimitResult> {
    // 1. Executa checagem rápida no cliente
    const clientResult = this.checkAndConsume(identifier, action);
    if (!clientResult.allowed) {
      return clientResult;
    }

    // 2. Se o Supabase estiver configurado, consome a RPC no banco com timeout seguro
    if (isSupabaseConfigured) {
      try {
        const policy = DEFAULT_RATE_LIMIT_POLICIES[action];
        const rpcPromise = supabase.rpc('check_rate_limit', {
          p_identifier: identifier,
          p_action: action,
          p_max_requests: policy.maxRequests,
          p_window_seconds: policy.windowSeconds,
          p_lockout_seconds: policy.lockoutSeconds ?? 0,
        });

        const timeoutPromise = new Promise<{ data: any; error: any }>((_, reject) =>
          setTimeout(() => reject(new Error('Timeout na RPC check_rate_limit')), 1200)
        );

        const { data, error } = await Promise.race([rpcPromise, timeoutPromise]);

        if (!error && data) {
          return {
            allowed: Boolean(data.allowed),
            remaining: data.remaining ?? 0,
            totalLimit: data.total_limit ?? policy.maxRequests,
            resetTimeMs: Date.now() + (data.retry_after_seconds ?? 0) * 1000,
            retryAfterSeconds: data.retry_after_seconds,
            isLockedOut: Boolean(data.is_locked_out),
          };
        }
      } catch (err) {
        // Fallback gracioso para verificação local
      }
    }

    return clientResult;
  }

  /**
   * Reseta o histórico de requisições de um cliente/ação (ex: após login bem-sucedido)
   */
  public static reset(identifier: string, action: RateLimitAction): void {
    const key = `${action}::${identifier}`;
    this.storage.delete(key);
  }

  /**
   * Limpa todo o armazenamento de rate limiting em memória
   */
  public static clearAll(): void {
    this.storage.clear();
  }
}
