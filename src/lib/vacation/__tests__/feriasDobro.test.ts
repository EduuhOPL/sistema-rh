import { describe, it, expect } from 'vitest';
import { calcularFeriasDobro } from '../feriasDobro';

describe('calcularFeriasDobro', () => {
  const base = { inicioAquisitivo: '2024-03-10' };

  it('calcula os prazos do periodo', () => {
    const r = calcularFeriasDobro({ ...base, hoje: '2025-06-01' });
    expect(r.fimAquisitivo).toBe('2025-03-09');
    expect(r.limiteConcessivo).toBe('2026-03-09');
    expect(r.ultimoInicio).toBe('2026-02-08'); // 30 dias terminando em 09/03
    expect(r.status).toBe('NO_PRAZO');
  });

  it('classifica os status', () => {
    expect(calcularFeriasDobro({ ...base, hoje: '2024-12-01' }).status).toBe('EM_AQUISICAO');
    expect(calcularFeriasDobro({ ...base, hoje: '2026-02-01' }).status).toBe('URGENTE');
    expect(calcularFeriasDobro({ ...base, hoje: '2026-03-10' }).status).toBe('VENCIDA');
    expect(calcularFeriasDobro({ ...base, hoje: '2026-03-09' }).diasParaLimite).toBe(0);
  });

  it('estima o valor com 1/3 e dobra', () => {
    const r = calcularFeriasDobro({ ...base, hoje: '2026-04-01', salario: 3000 });
    expect(r.valorSimples).toBe(4000);
    expect(r.valorDobro).toBe(8000);
    expect(r.custoAdicional).toBe(4000);
  });

  it('trata 29/02 e fim de mes', () => {
    expect(calcularFeriasDobro({ inicioAquisitivo: '2024-02-29', hoje: '2024-03-01' }).fimAquisitivo).toBe('2025-02-27');
  });
});
