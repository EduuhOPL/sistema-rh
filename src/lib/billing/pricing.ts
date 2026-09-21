/** Espelho em TypeScript de public.compute_monthly_price_cents (mesmos casos testados nos dois lados). */
export interface BillingTier {
  from: number;
  to: number | null; // null = sem limite
  price_cents: number;
}

export interface BillingSettings {
  is_configured: boolean;
  min_price_cents: number;
  min_included_employees: number;
  tiers: BillingTier[];
  trial_days: number;
  grace_days: number;
  annual_months_free: number;
}

export function computeMonthlyPriceCents(employees: number, s: BillingSettings): number {
  let total = s.min_price_cents;
  if (employees > s.min_included_employees) {
    for (const t of s.tiers) {
      const upper = t.to ?? employees;
      total += Math.max(0, Math.min(employees, upper) - t.from + 1) * t.price_cents;
    }
  }
  return total;
}

/** Faixas precisam ser contiguas: a 1a comeca logo apos o minimo incluso, cada uma logo apos a anterior, a ultima sem limite. */
export function validateSettings(s: BillingSettings): string | null {
  if (s.min_price_cents < 0 || s.min_included_employees < 0) return 'Valores não podem ser negativos.';
  if (s.tiers.length === 0) return 'Defina ao menos uma faixa de preço por colaborador.';
  let expectedFrom = s.min_included_employees + 1;
  for (let i = 0; i < s.tiers.length; i++) {
    const t = s.tiers[i];
    if (t.price_cents < 0) return `Faixa ${i + 1}: preço negativo.`;
    if (t.from !== expectedFrom) return `Faixa ${i + 1} deve começar em ${expectedFrom}.`;
    const last = i === s.tiers.length - 1;
    if (last && t.to !== null) return 'A última faixa não pode ter limite (deixe o "até" em branco).';
    if (!last) {
      if (t.to === null || t.to < t.from) return `Faixa ${i + 1}: o "até" precisa ser maior ou igual a ${t.from}.`;
      expectedFrom = t.to + 1;
    }
  }
  return null;
}

export const annualPriceCents = (monthly: number, monthsFree: number): number => monthly * (12 - monthsFree);

export const formatBRL = (cents: number): string =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
