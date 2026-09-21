import { describe, expect, it } from 'vitest';
import { annualPriceCents, BillingSettings, computeMonthlyPriceCents, validateSettings } from '../pricing';

const defaults: BillingSettings = {
  is_configured: false,
  min_price_cents: 19900,
  min_included_employees: 15,
  tiers: [
    { from: 16, to: 100, price_cents: 1200 },
    { from: 101, to: null, price_cents: 900 },
  ],
  trial_days: 14,
  grace_days: 7,
  annual_months_free: 2,
};

describe('computeMonthlyPriceCents (mesmos casos do teste SQL)', () => {
  it.each([
    [0, 19900],
    [10, 19900],
    [15, 19900],
    [16, 21100],
    [50, 61900],
    [100, 121900],
    [200, 211900],
    [500, 481900],
  ])('%i colaboradores => %i centavos', (n, expected) => {
    expect(computeMonthlyPriceCents(n, defaults)).toBe(expected);
  });
});

describe('validateSettings', () => {
  it('aceita a configuracao padrao', () => expect(validateSettings(defaults)).toBeNull());

  it('exige faixas contiguas', () => {
    const gap = { ...defaults, tiers: [{ from: 20, to: null, price_cents: 1000 }] };
    expect(validateSettings(gap)).toMatch(/começar em 16/);
    const hole = { ...defaults, tiers: [{ from: 16, to: 50, price_cents: 1 }, { from: 60, to: null, price_cents: 1 }] };
    expect(validateSettings(hole)).toMatch(/começar em 51/);
  });

  it('a ultima faixa nao tem limite', () => {
    const capped = { ...defaults, tiers: [{ from: 16, to: 100, price_cents: 1200 }] };
    expect(validateSettings(capped)).toMatch(/sem limite|limite/);
  });

  it('recusa preco negativo e lista vazia', () => {
    expect(validateSettings({ ...defaults, min_price_cents: -1 })).toBeTruthy();
    expect(validateSettings({ ...defaults, tiers: [] })).toBeTruthy();
  });
});

describe('annualPriceCents', () => {
  it('desconta os meses gratis', () => expect(annualPriceCents(10000, 2)).toBe(100000));
});
