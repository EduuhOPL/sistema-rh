// ==============================================================================
// SERVIÇO DE CACHE DISTRIBUÍDO E EM MEMÓRIA (REDIS / L2 CACHE MANAGER)
// Gerenciamento de TTL, Namespaces, Invalidação por Tags e Métricas de Hit/Miss
// ==============================================================================

export interface CacheEntry<T> {
  value: T;
  expiresAt: number; // Timestamp em milissegundos
  tags: string[];
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  totalKeys: number;
  hitRatioPercent: number;
}

export class RedisCacheService {
  private static store: Map<string, CacheEntry<any>> = new Map();
  private static hits: number = 0;
  private static misses: number = 0;

  /**
   * Obtém um item do cache ou retorna null caso expirado/inexistente
   */
  public static async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);

    if (!entry) {
      this.misses++;
      return null;
    }

    // Verifica expiração por TTL
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }

    this.hits++;
    return entry.value as T;
  }

  /**
   * Salva um valor no cache com TTL (Tempo de Vida) e tags de invalidação
   * @param key Chave única no cache (ex: "company:config:c123")
   * @param value Dados a serem armazenados
   * @param ttlSeconds Tempo de vida em segundos (padrão: 300s = 5 minutos)
   * @param tags Lista de tags para invalidação em lote (ex: ["company", "settings"])
   */
  public static async set<T>(
    key: string,
    value: T,
    ttlSeconds: number = 300,
    tags: string[] = []
  ): Promise<void> {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.store.set(key, {
      value,
      expiresAt,
      tags,
    });
  }

  /**
   * Padrão Cache-Aside / Fetch-Through
   * Se a chave existir, retorna do cache. Caso contrário, executa o fetcher, armazena e retorna.
   */
  public static async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds: number = 300,
    tags: string[] = []
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const freshData = await fetcher();
    await this.set(key, freshData, ttlSeconds, tags);
    return freshData;
  }

  /**
   * Invalida uma chave específica
   */
  public static async invalidate(key: string): Promise<boolean> {
    return this.store.delete(key);
  }

  /**
   * Invalida todas as chaves associadas a uma tag (ex: ao atualizar o catálogo de benefícios)
   */
  public static async invalidateByTag(tag: string): Promise<number> {
    let deletedCount = 0;
    for (const [key, entry] of this.store.entries()) {
      if (entry.tags.includes(tag)) {
        this.store.delete(key);
        deletedCount++;
      }
    }
    return deletedCount;
  }

  /**
   * Limpa todo o cache
   */
  public static async flushAll(): Promise<void> {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Retorna métricas em tempo real sobre a eficiência do cache
   */
  public static getMetrics(): CacheMetrics {
    const totalRequests = this.hits + this.misses;
    const hitRatioPercent = totalRequests > 0 ? Math.round((this.hits / totalRequests) * 100) : 0;

    return {
      hits: this.hits,
      misses: this.misses,
      totalKeys: this.store.size,
      hitRatioPercent,
    };
  }
}
