import { describe, expect, it, vi } from 'vitest';
import { collectCompanyData, EXPORT_TABLES } from '../companyExport';

describe('collectCompanyData', () => {
  it('junta todas as tabelas e conta os registros', async () => {
    const fetchTable = vi.fn(async (source: string) => (source === 'profiles_detail' ? [{ id: 1 }, { id: 2 }] : []));
    const r = await collectCompanyData(fetchTable);
    expect(fetchTable).toHaveBeenCalledTimes(EXPORT_TABLES.length);
    expect(r.totais.colaboradores).toBe(2);
    expect(r.falhas).toEqual([]);
  });

  it('falha em uma tabela vira registro em "falhas" e as demais continuam', async () => {
    const fetchTable = async (source: string) => {
      if (source === 'payslips') throw new Error('permission denied');
      return [{ id: 'x' }];
    };
    const r = await collectCompanyData(fetchTable);
    expect(r.falhas).toEqual([{ tabela: 'holerites', erro: 'permission denied' }]);
    expect(r.dados.holerites).toEqual([]);
    expect(r.totais.colaboradores).toBe(1);
  });

  it('nunca exporta segredos nem tabelas internas', () => {
    const sources = EXPORT_TABLES.map((t) => t.source).join(' ');
    for (const forbidden of ['user_pins', 'user_trusted_devices', 'security_rate_limits', 'background_jobs', 'billing_', 'subscriptions']) {
      expect(sources).not.toContain(forbidden);
    }
  });

  it('informa o progresso', async () => {
    const onProgress = vi.fn();
    await collectCompanyData(async () => [], [{ name: 'a', source: 'a' }, { name: 'b', source: 'b' }], onProgress);
    expect(onProgress).toHaveBeenLastCalledWith(2, 2, '');
  });
});
