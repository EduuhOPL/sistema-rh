import { describe, expect, it } from 'vitest';
import { planSync, SyncInput } from '../asaasSync';

const base: SyncInput = {
  companyId: 'c1', companyName: 'Acme', asaasSubscriptionId: 'sub_1',
  employees: 12, expectedCents: 310000, currentCents: 300000, asaasStatus: 'ACTIVE', isExempt: false,
};

describe('planSync', () => {
  it('atualiza quando o valor calculado difere do valor no Asaas', () => {
    expect(planSync(base).action).toBe('UPDATE');
  });
  it('nao faz nada quando ja bate', () => {
    expect(planSync({ ...base, currentCents: 310000 }).action).toBe('OK');
  });
  it('na duvida nao altera: valor atual ilegivel, assinatura inativa, isenta ou valor zero', () => {
    expect(planSync({ ...base, currentCents: null }).action).toBe('SKIP');
    expect(planSync({ ...base, asaasStatus: 'INACTIVE' }).action).toBe('SKIP');
    expect(planSync({ ...base, isExempt: true }).action).toBe('SKIP');
    expect(planSync({ ...base, expectedCents: 0 }).action).toBe('SKIP');
    expect(planSync({ ...base, expectedCents: NaN }).action).toBe('SKIP');
  });
  it('sempre explica o motivo de um SKIP', () => {
    expect(planSync({ ...base, isExempt: true }).reason).toMatch(/isenta/);
  });
});
