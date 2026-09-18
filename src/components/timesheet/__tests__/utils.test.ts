import { describe, expect, it } from 'vitest';
import { applyApprovedSlotAdjustments } from '../utils';

describe('applyApprovedSlotAdjustments', () => {
  const punches = ['08:00', '12:00', '13:00', '18:00'];

  it('mantem as batidas originais sem tratamento', () => {
    expect(applyApprovedSlotAdjustments(punches, [])).toEqual(punches);
  });

  it('sobrepoe so a marcacao tratada e aprovada (TIME do Postgres vem com segundos)', () => {
    const result = applyApprovedSlotAdjustments(punches, [
      { slot: 'SAIDA_2', target_time: '17:30:00', status: 'APPROVED' },
    ]);
    expect(result).toEqual(['08:00', '12:00', '13:00', '17:30']);
  });

  it('preenche marcacao que faltava (dia com batida impar)', () => {
    const result = applyApprovedSlotAdjustments(['08:00', '12:00'], [
      { slot: 'ENTRADA_2', target_time: '13:00', status: 'APPROVED' },
      { slot: 'SAIDA_2', target_time: '18:00', status: 'APPROVED' },
    ]);
    expect(result).toEqual(['08:00', '12:00', '13:00', '18:00']);
  });

  it('ignora pendentes, recusados, OUTRA e ajustes sem marcacao', () => {
    const result = applyApprovedSlotAdjustments(punches, [
      { slot: 'ENTRADA_1', target_time: '07:00', status: 'PENDING' },
      { slot: 'SAIDA_1', target_time: '11:00', status: 'REJECTED' },
      { slot: 'OUTRA', target_time: '10:00', status: 'APPROVED' },
      { slot: null, target_time: '09:00', status: 'APPROVED' },
    ]);
    expect(result).toEqual(punches);
  });

  it('o tratamento mais recente da mesma marcacao prevalece', () => {
    const result = applyApprovedSlotAdjustments(punches, [
      { slot: 'ENTRADA_1', target_time: '09:00', status: 'APPROVED', created_at: '2026-09-02T10:00:00Z' },
      { slot: 'ENTRADA_1', target_time: '08:30', status: 'APPROVED', created_at: '2026-09-01T10:00:00Z' },
    ]);
    expect(result[0]).toBe('09:00');
  });
});
