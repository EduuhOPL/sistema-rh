import { describe, expect, it } from 'vitest';
import { recentMonths } from '../recentMonths';

describe('recentMonths', () => {
  it('comeca no mes atual e volta no tempo', () => {
    const r = recentMonths(new Date('2026-09-21T12:00:00Z'), 3);
    expect(r.map((m) => m.value)).toEqual(['2026-09', '2026-08', '2026-07']);
    expect(r[0].label).toBe('Setembro / 2026');
  });

  it('atravessa a virada de ano', () => {
    const r = recentMonths(new Date('2026-02-10T12:00:00Z'), 4);
    expect(r.map((m) => m.value)).toEqual(['2026-02', '2026-01', '2025-12', '2025-11']);
  });

  it('gera 12 meses por padrao', () => {
    expect(recentMonths(new Date('2026-09-21T12:00:00Z'))).toHaveLength(12);
  });
});
