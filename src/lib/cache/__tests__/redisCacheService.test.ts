import { describe, it, expect, beforeEach } from 'vitest';
import { RedisCacheService } from '../redisCacheService';

describe('Serviço de Cache Distribuído (RedisCacheService)', () => {
  beforeEach(async () => {
    await RedisCacheService.flushAll();
  });

  it('deve armazenar e recuperar valores com sucesso', async () => {
    await RedisCacheService.set('company:config:123', { name: 'TechCorp Matriz' }, 60);

    const cached = await RedisCacheService.get<{ name: string }>('company:config:123');
    expect(cached).not.toBeNull();
    expect(cached?.name).toBe('TechCorp Matriz');
  });

  it('deve suportar o padrão getOrSet (Cache-Aside)', async () => {
    let fetchCount = 0;
    const fetcher = async () => {
      fetchCount++;
      return { benefits: ['VT', 'VR', 'Saúde'] };
    };

    // 1ª chamada: executa o fetcher
    const res1 = await RedisCacheService.getOrSet('benefits:catalog', fetcher, 60);
    expect(res1.benefits.length).toBe(3);
    expect(fetchCount).toBe(1);

    // 2ª chamada: recupera do cache sem executar o fetcher novamente
    const res2 = await RedisCacheService.getOrSet('benefits:catalog', fetcher, 60);
    expect(res2.benefits.length).toBe(3);
    expect(fetchCount).toBe(1); // Não incrementou!
  });

  it('deve invalidar chaves por tags', async () => {
    await RedisCacheService.set('lms:course:1', { title: 'NR-10' }, 60, ['lms', 'courses']);
    await RedisCacheService.set('lms:course:2', { title: 'LGPD' }, 60, ['lms', 'courses']);
    await RedisCacheService.set('payroll:run:2026-08', { total: 50000 }, 60, ['payroll']);

    const deleted = await RedisCacheService.invalidateByTag('lms');
    expect(deleted).toBe(2);

    expect(await RedisCacheService.get('lms:course:1')).toBeNull();
    expect(await RedisCacheService.get('lms:course:2')).toBeNull();
    expect(await RedisCacheService.get('payroll:run:2026-08')).not.toBeNull();
  });

  it('deve computar métricas corretas de Hit Ratio', async () => {
    await RedisCacheService.set('key1', 'value1', 60);

    await RedisCacheService.get('key1'); // Hit
    await RedisCacheService.get('key1'); // Hit
    await RedisCacheService.get('key_inexistente'); // Miss

    const metrics = RedisCacheService.getMetrics();
    expect(metrics.hits).toBe(2);
    expect(metrics.misses).toBe(1);
    expect(metrics.hitRatioPercent).toBe(67);
  });
});
