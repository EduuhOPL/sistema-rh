import { describe, expect, it } from 'vitest';
import { billingBanner, blockedReason, daysUntil } from '../subscriptionState';

const now = new Date('2026-09-21T12:00:00Z');
const inDays = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString();

describe('daysUntil', () => {
  it('conta dias e devolve negativo se passou', () => {
    expect(daysUntil(inDays(3), now)).toBe(3);
    expect(daysUntil(inDays(-2), now)).toBe(-2);
    expect(daysUntil(null, now)).toBeNull();
  });
});

describe('billingBanner', () => {
  it('nao avisa cedo demais no teste, mas avisa nos ultimos 7 dias', () => {
    expect(billingBanner({ status: 'TRIAL', exempt: false, blocked: false, trial_ends_at: inDays(10) }, now)).toBeNull();
    expect(billingBanner({ status: 'TRIAL', exempt: false, blocked: false, trial_ends_at: inDays(5) }, now)?.tone).toBe('info');
    expect(billingBanner({ status: 'TRIAL', exempt: false, blocked: false, trial_ends_at: inDays(2) }, now)?.tone).toBe('warning');
  });

  it('avisa inadimplencia dentro da carencia', () => {
    const b = billingBanner({ status: 'PAST_DUE', exempt: false, blocked: false, grace_until: inDays(4) }, now);
    expect(b?.message).toMatch(/4 dia/);
  });

  it('nao avisa quando isenta, ativa ou ja bloqueada (a tela de bloqueio cuida)', () => {
    expect(billingBanner({ status: 'TRIAL', exempt: true, blocked: false, trial_ends_at: inDays(1) }, now)).toBeNull();
    expect(billingBanner({ status: 'ACTIVE', exempt: false, blocked: false }, now)).toBeNull();
    expect(billingBanner({ status: 'PAST_DUE', exempt: false, blocked: true, grace_until: inDays(-1) }, now)).toBeNull();
    expect(billingBanner(null, now)).toBeNull();
  });
});

describe('blockedReason', () => {
  it('explica o motivo por estado', () => {
    expect(blockedReason('TRIAL')).toMatch(/teste/);
    expect(blockedReason('PAST_DUE')).toMatch(/atraso/);
    expect(blockedReason('CANCELED')).toMatch(/cancelada/);
    expect(blockedReason('SUSPENDED')).toMatch(/suspensa/);
  });
});
