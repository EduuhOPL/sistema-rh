// ==============================================================================
// SERVIÇO DE RATE LIMITING E PROTEÇÃO CONTRA ABUSOS / DoS (SLIDING WINDOW)
// Controle de requisições por IP, Usuário e Ação (Login, Ponto, Relatórios, OCR)
// ==============================================================================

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

const DEFAULT_POLICIES: Record<RateLimitAction, RateLimitPolicy> = {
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
   * Verifica e consome 1 requisição na janela do cliente
   * @param identifier Identificador do cliente (ex: IP, UserID ou combinação `ip:action`)
   * @param action Tipo da ação auditada
   */
  public static checkAndConsume(
    identifier: string,
    action: RateLimitAction
  ): RateLimitResult {
    const policy = DEFAULT_POLICIES[action];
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
   * Reseta o histórico de requisições de um cliente/ação (ex: após login bem-sucedido)
   */
  public static reset(identifier: string, action: RateLimitAction): void {
    const key = `${action}::${identifier}`;
    this.storage.delete(key);
  }

  /**
   * Limpa todo o armazenamento de rate limiting
   */
  public static clearAll(): void {
    this.storage.clear();
  }
}
