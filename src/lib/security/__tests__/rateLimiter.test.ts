import { describe, it, expect, beforeEach } from 'vitest';
import { RateLimiter } from '../rateLimiter';

describe('Serviço de Rate Limiting (RateLimiter)', () => {
  beforeEach(() => {
    RateLimiter.clearAll();
  });

  it('deve permitir requisições dentro do limite configurado para Login', () => {
    const ip = '192.168.1.100';

    const r1 = RateLimiter.checkAndConsume(ip, 'LOGIN');
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(4);

    const r2 = RateLimiter.checkAndConsume(ip, 'LOGIN');
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(3);
  });

  it('deve bloquear e aplicar lockout quando o limite de tentativas for atingido', () => {
    const ip = '192.168.1.200';

    // Consome 5 tentativas
    for (let i = 0; i < 5; i++) {
      RateLimiter.checkAndConsume(ip, 'LOGIN');
    }

    // 6ª tentativa: deve ser bloqueada
    const rBlocked = RateLimiter.checkAndConsume(ip, 'LOGIN');
    expect(rBlocked.allowed).toBe(false);
    expect(rBlocked.remaining).toBe(0);
    expect(rBlocked.isLockedOut).toBe(true);
    expect(rBlocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('deve aplicar debounce na batida de ponto para evitar cliques múltiplos', () => {
    const userId = 'user-emp-123';

    // 1ª batida: autorizada
    const r1 = RateLimiter.checkAndConsume(userId, 'PUNCH_CLOCK');
    expect(r1.allowed).toBe(true);

    // 2ª batida imediata: bloqueada pelo debounce
    const r2 = RateLimiter.checkAndConsume(userId, 'PUNCH_CLOCK');
    expect(r2.allowed).toBe(false);
    expect(r2.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('deve permitir resetar o histórico após sucesso', () => {
    const ip = '192.168.1.50';

    RateLimiter.checkAndConsume(ip, 'LOGIN');
    RateLimiter.checkAndConsume(ip, 'LOGIN');

    RateLimiter.reset(ip, 'LOGIN');

    const fresh = RateLimiter.checkAndConsume(ip, 'LOGIN');
    expect(fresh.remaining).toBe(4); // Resetou para a contagem inicial
  });

  it('deve suportar validação assíncrona com fallback integrado', async () => {
    // Identificador único por execução: checkAndConsumeAsync chama o RPC real
    // do Supabase quando configurado, e um IP fixo acumularia estado entre
    // rodadas de teste no banco remoto (RateLimiter.clearAll() só limpa o
    // estado local em memória, não a tabela security_rate_limits).
    const ip = `192.168.1.99-${Date.now()}-${Math.random()}`;
    const asyncResult = await RateLimiter.checkAndConsumeAsync(ip, 'LOGIN');
    expect(asyncResult.allowed).toBe(true);
    expect(asyncResult.remaining).toBe(4);
  });
});
